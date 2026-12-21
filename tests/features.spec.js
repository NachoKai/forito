import { expect, test } from '@playwright/test'

const API_URL = process.env.E2E_API_URL || 'https://forito-server.onrender.com/api'
const PASSWORD = process.env.E2E_PASSWORD || 'password123'
const runId = Date.now()

let email = process.env.E2E_EMAIL || `e2e_${runId}@example.com`
let token
let userId
let userName
let createdPostId

const api = async (request, path, options = {}) => {
	const response = await request.fetch(`${API_URL}${path}`, {
		...options,
		headers: {
			'Content-Type': 'application/json',
			...(token ? { Authorization: `Bearer ${token}` } : {}),
			...(options.headers || {}),
		},
	})

	return response
}

const unwrapAuth = data => {
	if (data?.result) return data
	if (data?.data?.result) return data.data

	return {}
}

const getUserId = result => result?.googleId || result?._id

test.describe.configure({ mode: 'serial' })

test.beforeAll(async ({ request }) => {
	let authResult

	if (process.env.E2E_EMAIL) {
		const response = await api(request, '/user/login', {
			method: 'POST',
			data: { email, password: PASSWORD },
		})

		expect(response.ok()).toBeTruthy()
		const auth = unwrapAuth(await response.json())

		token = auth.token
		authResult = auth.result
	} else {
		const response = await api(request, '/user/signup', {
			method: 'POST',
			data: {
				email,
				password: PASSWORD,
				confirmPassword: PASSWORD,
				firstName: 'Playwright',
				lastName: `Tester${runId}`,
			},
		})

		expect(response.ok()).toBeTruthy()
		const auth = unwrapAuth(await response.json())

		token = auth.token
		authResult = auth.result
	}

	userId = getUserId(authResult)
	userName = authResult?.name
	expect(token).toBeTruthy()
	expect(userId).toBeTruthy()
})

test.afterAll(async ({ request }) => {
	if (!createdPostId || !token) return

	await api(request, `/posts/${createdPostId}`, { method: 'DELETE' })
})

test('comments, likes, bookmarks, create, edit and delete posts work', async ({
	page,
}) => {
	// --- Login through the UI ---
	await page.goto('/auth')
	await page.locator('[data-cy="auth-email"]').fill(email)
	await page.locator('[data-cy="auth-password"]').fill(PASSWORD)
	await page.locator('[data-cy="auth-login-signup-button"]').click()
	await page.waitForURL('**/posts')
	await expect(page.locator('[data-cy="navbar-username"]')).toBeVisible()

	// --- Create post (tags with a space after the comma must be accepted) ---
	const title = `E2E Post ${runId}`
	const message = `E2E message ${runId}`
	const tags = 'e2e, playwright'

	await page.getByRole('button', { name: 'Create Post' }).click()
	await page.locator('[data-cy="form-title"]').fill(title)
	await page.locator('[data-cy="form-message"]').fill(message)
	await page.locator('[data-cy="form-tags"]').fill(tags)
	await expect(page.locator('[data-cy="form-submit-button"]')).toBeEnabled()
	await page.locator('[data-cy="form-submit-button"]').click()

	await page.waitForURL(/\/posts\/[0-9a-f]{24}$/)
	createdPostId = page.url().split('/posts/')[1]
	await expect(page.locator('[data-cy="post-details-title"]')).toHaveText(title)
	await expect(page.locator('[data-cy="post-details-message"]')).toHaveText(message)

	const postCard = (cardTitle = title) =>
		page.locator('.container').filter({
			has: page.getByText(cardTitle, { exact: true }),
		})

	const clickAndWait = async (locator, urlPart, method) => {
		const [response] = await Promise.all([
			page.waitForResponse(
				r => r.url().includes(urlPart) && r.request().method() === method
			),
			locator.click(),
		])

		expect(response.ok()).toBeTruthy()
	}

	// Post shows up on Home and on the creator page
	await page.goto('/posts')
	await expect(postCard()).toBeVisible()
	await page.goto(`/creator/${userId}`)
	await expect(postCard()).toBeVisible()

	// --- Like (toggle, persist and sync across pages) ---
	await page.goto('/posts')
	await expect(postCard().getByRole('button', { name: /^Like$/ })).toBeVisible()
	await clickAndWait(
		postCard().getByRole('button', { name: /^Like$/ }),
		`/posts/${createdPostId}/likePost`,
		'PATCH'
	)
	await expect(postCard().getByRole('button', { name: /^1 Like$/ })).toBeVisible()

	await page.reload()
	await expect(postCard().getByRole('button', { name: /^1 Like$/ })).toBeVisible()

	await clickAndWait(
		postCard().getByRole('button', { name: /^1 Like$/ }),
		`/posts/${createdPostId}/likePost`,
		'PATCH'
	)
	await expect(postCard().getByRole('button', { name: /^Like$/ })).toBeVisible()
	await clickAndWait(
		postCard().getByRole('button', { name: /^Like$/ }),
		`/posts/${createdPostId}/likePost`,
		'PATCH'
	)
	await expect(postCard().getByRole('button', { name: /^1 Like$/ })).toBeVisible()

	await page.goto(`/creator/${userId}`)
	await expect(postCard()).toBeVisible()
	await page.goto('/posts')
	await expect(postCard().getByRole('button', { name: /^1 Like$/ })).toBeVisible()

	// --- Bookmark / save (persist and show in Saved Posts, then unsave) ---
	await expect(postCard().getByRole('button', { name: /^Save$/ })).toBeVisible()
	await clickAndWait(
		postCard().getByRole('button', { name: /^Save$/ }),
		`/posts/${createdPostId}/savePost`,
		'PATCH'
	)
	await expect(postCard().getByRole('button', { name: /^Saved$/ })).toBeVisible()

	await page.reload()
	await expect(postCard().getByRole('button', { name: /^Saved$/ })).toBeVisible()

	await page.goto(`/saved/${userId}`)
	await expect(postCard()).toBeVisible()

	await page.goto('/posts')
	await expect(postCard().getByRole('button', { name: /^Saved$/ })).toBeVisible()
	await clickAndWait(
		postCard().getByRole('button', { name: /^Saved$/ }),
		`/posts/${createdPostId}/savePost`,
		'PATCH'
	)
	await expect(postCard().getByRole('button', { name: /^Save$/ })).toBeVisible()

	await page.goto(`/saved/${userId}`)
	await expect(page.getByText('No saved posts were found.')).toBeVisible()

	// Save it again so edit can also be verified from Saved Posts
	await page.goto('/posts')
	await clickAndWait(
		postCard().getByRole('button', { name: /^Save$/ }),
		`/posts/${createdPostId}/savePost`,
		'PATCH'
	)
	await expect(postCard().getByRole('button', { name: /^Saved$/ })).toBeVisible()

	// --- Comments (add, persist, count on card, delete as admin) ---
	const commentText = `E2E comment ${runId}`

	await page.goto(`/posts/${createdPostId}`)
	await page.locator('textarea[name="comment"]').fill(commentText)
	await page.getByRole('button', { name: 'Comment', exact: true }).click()
	await expect(page.getByText(commentText)).toHaveCount(1)
	await expect(page.locator('textarea[name="comment"]')).toHaveValue('')

	await page.reload()
	await expect(page.getByText(commentText)).toHaveCount(1)

	await page.goto('/posts')
	await expect(
		postCard().getByRole('button', { name: /^1 Comment$/ })
	).toBeVisible()

	// Delete the comment (the E2E user is configured as admin in the local build)
	await page.goto(`/posts/${createdPostId}`)
	await expect(page.getByText(commentText)).toHaveCount(1)
	const deleteCommentButton = page.getByRole('button', { name: 'Delete' })
	if (await deleteCommentButton.count()) {
		await deleteCommentButton.click()
		await expect(page.getByText(commentText)).toHaveCount(0)
		await expect(page.getByText('No comments yet')).toBeVisible()

		await page.reload()
		await expect(page.getByText(commentText)).toHaveCount(0)
		await expect(page.getByText('No comments yet')).toBeVisible()
	}

	// --- Edit post (payload accepted, UI and detail query updated) ---
	const editedTitle = `E2E Post edited ${runId}`
	const editedMessage = `E2E message edited ${runId}`

	await page.goto('/posts')
	await postCard().getByRole('button', { name: 'Edit', exact: true }).click()
	await expect(page.locator('[data-cy="form-title"]')).toHaveValue(title)
	await expect(page.locator('[data-cy="form-message"]')).toHaveValue(message)

	await page.locator('[data-cy="form-title"]').fill(editedTitle)
	await page.locator('[data-cy="form-message"]').fill(editedMessage)
	await page.locator('[data-cy="form-tags"]').fill('e2e, edited')
	await expect(page.locator('[data-cy="form-submit-button"]')).toBeEnabled()
	await page.locator('[data-cy="form-submit-button"]').click()

	await expect(page.getByText('Post successfully updated.')).toBeVisible()
	await expect(postCard(editedTitle)).toBeVisible()
	await expect(postCard(editedTitle)).toContainText(editedMessage)
	await expect(postCard(editedTitle)).toContainText('1 Like')

	// Open details from the list (uses cached post query, must show the edit)
	await postCard(editedTitle)
		.getByRole('button', { name: editedTitle, exact: true })
		.click()
	await page.waitForURL(`**/posts/${createdPostId}`)
	await expect(page.locator('[data-cy="post-details-title"]')).toHaveText(editedTitle)
	await expect(page.locator('[data-cy="post-details-message"]')).toHaveText(
		editedMessage
	)

	// Edit also reflected on Saved Posts and Creator pages
	await page.goto(`/saved/${userId}`)
	await expect(postCard(editedTitle)).toBeVisible()
	await page.goto(`/creator/${userId}`)
	await expect(postCard(editedTitle)).toBeVisible()
	await expect(postCard(editedTitle)).toContainText(editedMessage)

	// --- Delete post (from Home, then verify everywhere) ---
	await page.goto('/posts')
	await expect(postCard(editedTitle)).toBeVisible()
	await postCard(editedTitle)
		.getByRole('button', { name: 'Delete', exact: true })
		.click()
	await expect(
		page.getByText('Are you sure you want to delete this post?')
	).toBeVisible()
	await clickAndWait(
		page.getByRole('button', { name: 'Delete', exact: true }).last(),
		`/posts/${createdPostId}`,
		'DELETE'
	)

	await expect(postCard(editedTitle)).toHaveCount(0)
	await page.goto(`/creator/${userId}`)
	await expect(postCard(editedTitle)).toHaveCount(0)
	await page.goto(`/saved/${userId}`)
	await expect(page.getByText('No saved posts were found.')).toBeVisible()

	createdPostId = null
})
