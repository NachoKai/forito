import { getPublicPosts } from '../../utils/getPublicPosts'

describe('getPublicPosts', () => {
	let posts

	beforeEach(() => {
		posts = null
		localStorage.clear()
	})

	it('should get public posts', () => {
		posts = [
			{
				_id: '1',
				title: 'post 1',
				privacy: 'public',
				creator: '123',
			},
			{
				_id: '2',
				title: 'post 2',
				privacy: 'public',
				creator: '123',
			},
			{
				_id: '3',
				title: 'post 3',
				privacy: 'public',
				creator: '123',
			},
		]

		const result = getPublicPosts(posts)

		expect(result).toEqual(posts)
	})

	it('should not get private posts', () => {
		posts = [
			{
				_id: '1',
				title: 'post 1',
				privacy: 'private',
				creator: '123',
			},
			{
				_id: '2',
				title: 'post 2',
				privacy: 'private',
				creator: '123',
			},
			{
				_id: '3',
				title: 'post 3',
				privacy: 'private',
				creator: '123',
			},
		]

		const result = getPublicPosts(posts)

		expect(result).toEqual([])
	})

	it('should show private posts to their creator only', () => {
		posts = [
			{
				_id: '1',
				title: 'private post',
				privacy: 'private',
				creator: '123',
			},
		]

		localStorage.setItem(
			'forito-profile',
			JSON.stringify({ result: { _id: '123', email: 'creator@example.com' } })
		)

		expect(getPublicPosts(posts)).toEqual(posts)

		localStorage.setItem(
			'forito-profile',
			JSON.stringify({ result: { _id: '456', email: 'other@example.com' } })
		)

		expect(getPublicPosts(posts)).toEqual([])
	})

	it('should not show private posts to admins who are not the creator', () => {
		posts = [
			{
				_id: '1',
				title: 'private post',
				privacy: 'private',
				creator: '123',
			},
		]
		process.env.REACT_APP_ADMIN = 'admin@example.com'

		localStorage.setItem(
			'forito-profile',
			JSON.stringify({ result: { _id: '456', email: 'admin@example.com' } })
		)

		expect(getPublicPosts(posts)).toEqual([])
		delete process.env.REACT_APP_ADMIN
	})
})
