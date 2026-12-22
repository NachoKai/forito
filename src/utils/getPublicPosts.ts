import { checkIsPostCreator } from './checkIsPostCreator'
import { PostI, UserI } from '../types'
import { getUserLocalStorage } from './getUserLocalStorage'

export const getPublicPosts = (posts: PostI[]) => {
	const user: UserI = getUserLocalStorage()

	const filteredPosts = posts?.filter((post: PostI) => {
		const isPrivate = post?.privacy === 'private'
		const creator = post?.creator
		const isPostCreator = checkIsPostCreator(user, creator)

		return !isPrivate || isPostCreator
	})

	return filteredPosts || []
}
