import { expect, test } from '@playwright/test'

const API_URL = process.env.E2E_API_URL || 'https://forito-server.vercel.app/api'
const PASSWORD = process.env.E2E_PASSWORD || 'password123'
const runId = Date.now()
const shortRunId = runId.toString(36)

const api = async (request, path, { token, method = 'GET', data, headers = {} } = {}) => {
	return request.fetch(`${API_URL}${path}`, {
		method,
		data,
		headers: {
			'Content-Type': 'application/json',
			...(token ? { Authorization: `Bearer ${token}` } : {}),
			...headers,
		},
	})
}

const unwrapAuth = data => {
	if (data?.result) return data
	if (data?.data?.result) return data.data

	return {}
}

const getUserId = result => result?.googleId || result?._id

const signup = async (request, email, firstName, lastName) => {
	const response = await api(request, '/user/signup', {
		method: 'POST',
		data: {
			email,
			password: PASSWORD,
			confirmPassword: PASSWORD,
			firstName,
			lastName,
		},
	})

	expect(response.ok()).toBeTruthy()
	const auth = unwrapAuth(await response.json())

	return {
		email,
		token: auth.token,
		userId: getUserId(auth.result),
	}
}

const login = async (request, email) => {
	const response = await api(request, '/user/login', {
		method: 'POST',
		data: { email, password: PASSWORD },
	})

	expect(response.ok()).toBeTruthy()
	const auth = unwrapAuth(await response.json())

	return {
		token: auth.token,
		userId: getUserId(auth.result),
	}
}

test.describe.configure({ mode: 'serial' })

test('private posts are only visible to their creator', async ({ page, request }) => {
	test.setTimeout(120_000)
	const creatorEmail = process.env.E2E_EMAIL || `pw_p_${shortRunId}@example.com`
	const creator = process.env.E2E_EMAIL
		? await login(request, creatorEmail)
		: await signup(request, creatorEmail, 'Privacy', 'Creator')
	const outsider = await signup(
		request,
		`pw_o_${shortRunId}@example.com`,
		'Privacy',
		'Outsider'
	)

	const tag = `privacy${runId}`
	const publicTitle = `Privacy test ${runId} public`
	const privateTitle = `Privacy test ${runId} private`
	const publicMessage = `Visible message ${runId}`
	const privateMessage = `Secret message ${runId}`

	const createPost = async (title, message, privacy) => {
		const response = await api(request, '/posts', {
			method: 'POST',
			token: creator.token,
			data: {
				title,
				message,
				name: 'Privacy Creator',
				tags: [tag],
				privacy,
				selectedFile: { url: null, name: null, id: null },
				alt: title,
			},
		})

		expect(response.ok()).toBeTruthy()

		return response.json()
	}

	const publicPost = await createPost(publicTitle, publicMessage, 'public')
	const privatePost = await createPost(privateTitle, privateMessage, 'private')

	// Give both posts a like so top posts also has to filter the private one.
	for (const post of [publicPost, privatePost]) {
		const likeResponse = await api(request, `/posts/${post._id}/likePost`, {
			method: 'PATCH',
			token: creator.token,
		})

		expect(likeResponse.ok()).toBeTruthy()
	}

	const getJson = async (path, token) => {
		const response = await api(request, path, { token })

		return { response, body: await response.json() }
	}

	const expectApiHiddenFromOutsider = async token => {
		const list = await getJson('/posts?page=1', token)

		expect(list.response.ok()).toBeTruthy()
		expect(list.body.data.map(post => post._id)).toContain(publicPost._id)
		expect(list.body.data.map(post => post._id)).not.toContain(privatePost._id)

		const top = await getJson('/posts/top', token)

		expect(top.response.ok()).toBeTruthy()
		expect(top.body.data.map(post => post._id)).toContain(publicPost._id)
		expect(top.body.data.map(post => post._id)).not.toContain(privatePost._id)

		const creatorPosts = await getJson(`/posts/creator?id=${creator.userId}`, token)

		expect(creatorPosts.response.ok()).toBeTruthy()
		expect(creatorPosts.body.data.map(post => post._id)).toContain(publicPost._id)
		expect(creatorPosts.body.data.map(post => post._id)).not.toContain(privatePost._id)

		const search = await getJson(
			`/posts/search?searchQuery=Privacy%20test%20${runId}`,
			token
		)

		expect(search.response.ok()).toBeTruthy()
		expect(search.body.data.map(post => post._id)).toContain(publicPost._id)
		expect(search.body.data.map(post => post._id)).not.toContain(privatePost._id)

		const tags = await getJson(`/posts/search?tags=${tag}`, token)

		expect(tags.response.ok()).toBeTruthy()
		expect(tags.body.data.map(post => post._id)).toContain(publicPost._id)
		expect(tags.body.data.map(post => post._id)).not.toContain(privatePost._id)

		const direct = await getJson(`/posts/${privatePost._id}`, token)

		expect(direct.response.status()).toBe(404)
		expect(JSON.stringify(direct.body)).not.toContain(privateMessage)
	}

	try {
		// API-level checks: the backend must not leak private posts to anonymous
		// visitors or to other logged-in users.
		await expectApiHiddenFromOutsider()
		await expectApiHiddenFromOutsider(outsider.token)

		for (const path of ['/posts?page=1', '/posts/top', '/posts/search?tags=' + tag]) {
			const creatorResult = await getJson(path, creator.token)

			expect(creatorResult.response.ok()).toBeTruthy()
			expect(creatorResult.body.data.map(post => post._id)).toContain(privatePost._id)
		}
		const creatorDirect = await getJson(`/posts/${privatePost._id}`, creator.token)

		expect(creatorDirect.response.ok()).toBeTruthy()
		expect(creatorDirect.body._id).toBe(privatePost._id)

		const postCard = title =>
			page.locator('.container').filter({
				has: page.getByText(title, { exact: true }),
			})

		const loginAs = async (email, password = PASSWORD) => {
			await page.goto('/auth')
			await page.locator('[data-cy="auth-email"]').fill(email)
			await page.locator('[data-cy="auth-password"]').fill(password)
			await page.locator('[data-cy="auth-login-signup-button"]').click()
			await page.waitForURL('**/posts')
		}

		const expectPublicVisiblePrivateHidden = async () => {
			await page.goto('/posts')
			await expect(postCard(publicTitle)).toBeVisible()
			await expect(page.getByText(privateTitle)).toHaveCount(0)
			await expect(page.getByText(privateMessage)).toHaveCount(0)

			await page.goto(`/creator/${creator.userId}`)
			await expect(postCard(publicTitle)).toBeVisible()
			await expect(page.getByText(privateTitle)).toHaveCount(0)
			await expect(page.getByText('1 Post', { exact: true })).toBeVisible()
		}

		// Anonymous visitor
		await page.goto('/posts')
		await expectPublicVisiblePrivateHidden()

		await page.goto(`/tags/${tag}`)
		await expect(postCard(publicTitle)).toBeVisible()
		await expect(page.getByText(privateTitle)).toHaveCount(0)
		await expect(page.getByText('1 Post', { exact: true })).toBeVisible()

		await page.goto(`/search?searchQuery=${encodeURIComponent(`Privacy test ${runId}`)}`)
		await expect(postCard(publicTitle)).toBeVisible()
		await expect(page.getByText(privateTitle)).toHaveCount(0)

		await page.goto('/posts/top')
		await expect(postCard(publicTitle)).toBeVisible()
		await expect(page.getByText(privateTitle)).toHaveCount(0)

		// Recommended posts on a public post must not leak private posts with the same tag
		await page.goto(`/posts/${publicPost._id}`)
		await expect(page.locator('[data-cy="post-details-title"]')).toHaveText(publicTitle)
		await expect(page.getByText(privateTitle)).toHaveCount(0)
		await expect(page.getByText(privateMessage)).toHaveCount(0)

		// Direct URL for a private post
		await page.goto(`/posts/${privatePost._id}`)
		await expect(page.getByText(privateTitle)).toHaveCount(0)
		await expect(page.getByText(privateMessage)).toHaveCount(0)
		await expect(page.getByText('Something went wrong. Try again later.')).toBeVisible({
			timeout: 15_000,
		})

		// Another logged-in user
		await loginAs(outsider.email)
		await expectPublicVisiblePrivateHidden()
		await page.goto(`/posts/${privatePost._id}`)
		await expect(page.getByText(privateTitle)).toHaveCount(0)
		await expect(page.getByText(privateMessage)).toHaveCount(0)
		await expect(page.getByText('Something went wrong. Try again later.')).toBeVisible({
			timeout: 15_000,
		})

		// Creator can see both posts
		await page.evaluate(() => localStorage.clear())
		await loginAs(creatorEmail)
		await page.goto('/posts')
		await expect(postCard(publicTitle)).toBeVisible()
		await expect(postCard(privateTitle)).toBeVisible()
		await expect(postCard(privateTitle)).toContainText(privateMessage)

		await page.goto(`/creator/${creator.userId}`)
		await expect(postCard(publicTitle)).toBeVisible()
		await expect(postCard(privateTitle)).toBeVisible()
		await expect(page.getByText('2 Posts', { exact: true })).toBeVisible()

		await page.goto(`/posts/${privatePost._id}`)
		await expect(page.locator('[data-cy="post-details-title"]')).toHaveText(privateTitle)
		await expect(page.locator('[data-cy="post-details-message"]')).toHaveText(
			privateMessage
		)

		// Changing a public post to private through the edit form hides it from others
		await page.goto('/posts')
		await postCard(publicTitle).getByRole('button', { name: 'Edit', exact: true }).click()
		await expect(page.locator('[data-cy="form-title"]')).toHaveValue(publicTitle)
		await page.getByRole('radio', { name: 'Private' }).check({ force: true })
		await page.locator('[data-cy="form-submit-button"]').click()
		await expect(page.getByText('Post successfully updated.')).toBeVisible()

		await page.evaluate(() => localStorage.clear())
		await page.goto('/posts')
		await expect(page.getByText(publicTitle)).toHaveCount(0)
		await expect(page.getByText(privateTitle)).toHaveCount(0)

		await page.goto(`/posts/${publicPost._id}`)
		await expect(page.getByText(publicTitle)).toHaveCount(0)
		await expect(page.getByText(publicMessage)).toHaveCount(0)
		await expect(page.getByText('Something went wrong. Try again later.')).toBeVisible({
			timeout: 15_000,
		})
	} finally {
		for (const post of [publicPost, privatePost]) {
			await api(request, `/posts/${post._id}`, {
				method: 'DELETE',
				token: creator.token,
			})
		}
	}
})
