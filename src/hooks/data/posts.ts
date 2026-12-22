import { QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'

import {
	addComment,
	createPost,
	deleteComment,
	deletePost,
	getAllPosts,
	getPost,
	getPosts,
	getPostsByCreator,
	getPostsBySearch,
	getSavedPosts,
	likePost,
	savePost,
	updatePost,
} from '../../clients/postsClients'
import { CommentI, PostI, SearchQueryI } from '../../types'
import { getUserLocalStorage } from '../../utils/getUserLocalStorage'
import { showError } from '../../utils/showError'
import { showSuccess } from '../../utils/showSuccess'

interface UpdatePostParams {
	id: string
	post: Partial<PostI>
}

interface AddCommentParams {
	id: string
	value: CommentI
}

interface DeleteCommentParams {
	id: string
	commentId: string
}

const invalidatePostLists = (queryClient: ReturnType<typeof useQueryClient>) =>
	Promise.all([
		queryClient.invalidateQueries({ queryKey: ['postsQuery'] }),
		queryClient.invalidateQueries({ queryKey: ['allPostsQuery'] }),
		queryClient.invalidateQueries({ queryKey: ['postsByCreatorQuery'] }),
		queryClient.invalidateQueries({ queryKey: ['postsBySearchQuery'] }),
		queryClient.invalidateQueries({ queryKey: ['savedPostsQuery'] }),
	])

const invalidatePost = (queryClient: ReturnType<typeof useQueryClient>, id: string) =>
	Promise.all([
		queryClient.invalidateQueries({ queryKey: ['postQuery', id] }),
		invalidatePostLists(queryClient),
	])

const POST_QUERY_KEYS = [
	'allPostsQuery',
	'postQuery',
	'postsQuery',
	'postsBySearchQuery',
	'postsByCreatorQuery',
	'savedPostsQuery',
]

const getCurrentUserId = () => {
	const user = getUserLocalStorage()

	return user?.result?.googleId || user?.result?._id || null
}

const toggleUserId = (ids: string[] | undefined, userId: string) =>
	ids?.includes(userId) ? ids.filter(id => id !== userId) : [...(ids || []), userId]

// Apply a change to one post in every cached list and detail query.
const updatePostInCaches = (
	queryClient: QueryClient,
	postId: string,
	update: (post: PostI) => PostI
) => {
	const updateList = (list?: PostI[]) =>
		list?.map(post => (post?._id === postId ? update(post) : post))

	queryClient.setQueriesData({ queryKey: ['allPostsQuery'] }, (old: any) =>
		old?.data?.data
			? { ...old, data: { ...old.data, data: updateList(old.data.data) } }
			: old
	)

	queryClient.setQueriesData({ queryKey: ['postsQuery'] }, (old: any) =>
		old?.data ? { ...old, data: updateList(old.data) } : old
	)

	queryClient.setQueriesData({ queryKey: ['postsBySearchQuery'] }, (old: any) =>
		old?.data?.data
			? { ...old, data: { ...old.data, data: updateList(old.data.data) } }
			: old
	)

	queryClient.setQueriesData({ queryKey: ['postsByCreatorQuery'] }, (old: any) =>
		old?.data?.data
			? { ...old, data: { ...old.data, data: updateList(old.data.data) } }
			: old
	)

	queryClient.setQueriesData({ queryKey: ['savedPostsQuery'] }, (old: any) =>
		old?.data ? { ...old, data: updateList(old.data) } : old
	)

	queryClient.setQueriesData({ queryKey: ['postQuery'] }, (old: any) =>
		old?.data?._id === postId ? { ...old, data: update(old.data) } : old
	)
}

const snapshotPostQueries = (queryClient: QueryClient) =>
	POST_QUERY_KEYS.flatMap(key => queryClient.getQueriesData({ queryKey: [key] }))

const cancelPostQueries = (queryClient: QueryClient) =>
	Promise.all(POST_QUERY_KEYS.map(key => queryClient.cancelQueries({ queryKey: [key] })))

const restorePostQueries = (
	queryClient: QueryClient,
	snapshot: ReturnType<typeof snapshotPostQueries> | undefined
) => {
	snapshot?.forEach(([queryKey, data]) => {
		queryClient.setQueryData(queryKey, data)
	})
}

export const useAllPosts = () => {
	const allPostsQuery = useQuery({
		queryKey: ['allPostsQuery'],
		queryFn: async () => {
			try {
				return await getAllPosts()
			} catch (err) {
				console.error(err)
				throw err
			}
		},
		staleTime: 5 * 60 * 1000,
		onError: () => {
			showError('Something went wrong when trying to get all posts. Please try again.')
		},
	})

	return {
		...allPostsQuery,
		allPosts: allPostsQuery.data?.data?.data,
		count: allPostsQuery.data?.data?.count || 0,
	}
}

export const usePost = (id: string | undefined) => {
	const postQuery = useQuery({
		queryKey: ['postQuery', id],
		queryFn: async () => {
			try {
				return await getPost(id!)
			} catch (err) {
				console.error(err)
				throw err
			}
		},
		enabled: !!id,
		staleTime: 5 * 60 * 1000,
		onError: () => {
			showError('Something went wrong when trying to get post. Please try again.')
		},
	})

	return {
		...postQuery,
		post: postQuery.data?.data,
	}
}

export const usePosts = (page: number) => {
	const postsQuery = useQuery({
		queryKey: ['postsQuery', page],
		queryFn: async () => {
			try {
				const {
					data: { data, currentPage, numberOfPages, count },
				} = await getPosts(page)

				return { data, currentPage, numberOfPages, count }
			} catch (err) {
				console.error(err)
				throw err
			}
		},
		enabled: !!page,
		staleTime: 5 * 60 * 1000,
		onError: () => {
			showError('Something went wrong when trying to get posts. Please try again.')
		},
	})

	return {
		...postsQuery,
		posts: postsQuery.data?.data,
		currentPage: postsQuery.data?.currentPage || 1,
		numberOfPages: postsQuery.data?.numberOfPages || 1,
		count: postsQuery.data?.count || 0,
	}
}

export const usePostsBySearch = (
	searchQuery: SearchQueryI | { search: string | null; tags: string | null }
) => {
	const postsBySearchQuery = useQuery({
		queryKey: ['postsBySearchQuery', searchQuery],
		queryFn: async () => {
			try {
				return await getPostsBySearch(searchQuery)
			} catch (err) {
				console.error(err)
				throw err
			}
		},
		enabled: !!searchQuery,
		staleTime: 5 * 60 * 1000,
		onError: () => {
			showError(
				'Something went wrong when trying to get posts by search. Please try again.'
			)
		},
	})

	return {
		...postsBySearchQuery,
		postsBySearch: postsBySearchQuery.data?.data?.data,
	}
}

export const usePostsByCreator = (id: string | undefined) => {
	const postsByCreatorQuery = useQuery({
		queryKey: ['postsByCreatorQuery', id],
		queryFn: async () => {
			try {
				return await getPostsByCreator(id!)
			} catch (err) {
				console.error(err)
				throw err
			}
		},
		enabled: !!id,
		staleTime: 5 * 60 * 1000,
		onError: () => {
			showError(
				'Something went wrong when trying to get posts by creator. Please try again.'
			)
		},
	})

	return {
		...postsByCreatorQuery,
		postsByCreator: postsByCreatorQuery.data?.data?.data,
		count: postsByCreatorQuery.data?.data?.count || 0,
	}
}

export const useSavedPosts = (id: string | undefined) => {
	const savedPostsQuery = useQuery({
		queryKey: ['savedPostsQuery', id],
		queryFn: async () => {
			try {
				const {
					data: { data, count },
				} = await getSavedPosts(id!)

				return { data, count }
			} catch (err) {
				console.error(err)
				throw err
			}
		},
		enabled: !!id,
		staleTime: 5 * 60 * 1000,
		onError: () => {
			showError('Something went wrong when trying to get saved posts. Please try again.')
		},
	})

	return {
		...savedPostsQuery,
		savedPosts: savedPostsQuery.data?.data,
		count: savedPostsQuery.data?.count || 0,
	}
}

export const useCreatePost = () => {
	const queryClient = useQueryClient()
	const navigate = useNavigate()

	return useMutation({
		mutationFn: async (post: Partial<PostI>) => {
			try {
				const { data } = await createPost(post)

				showSuccess('Post successfully created.')
				navigate(`/posts/${data._id}`)
			} catch (err) {
				console.error(err)
				throw err
			}
		},
		onSuccess: async () => {
			await invalidatePostLists(queryClient)
		},
		onError: () => {
			showError('Something went wrong when trying to create post. Please try again.')
		},
	})
}

export const useUpdatePost = () => {
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: async ({ id, post }: UpdatePostParams) => {
			try {
				await updatePost(id, post)

				showSuccess('Post successfully updated.')

				return { id }
			} catch (err) {
				console.error(err)
				throw err
			}
		},
		onSuccess: async ({ id }) => {
			await invalidatePost(queryClient, id)
		},
		onError: () => {
			showError('Something went wrong when trying to update post. Please try again.')
		},
	})
}

export const useDeletePost = () => {
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: async (id: string) => {
			try {
				await deletePost(id)

				return { id }
			} catch (err) {
				console.error(err)
				throw err
			}
		},
		onSuccess: async ({ id }) => {
			queryClient.removeQueries({ queryKey: ['postQuery', id] })
			await invalidatePostLists(queryClient)
		},
		onError: () => {
			showError('Something went wrong when trying to delete post. Please try again.')
		},
	})
}

export const useLikePost = () => {
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: async (id: string) => {
			try {
				const { data } = await likePost(id)

				return { id, post: data as PostI }
			} catch (err) {
				console.error(err)
				throw err
			}
		},
		onMutate: async (id: string) => {
			const userId = getCurrentUserId()

			await cancelPostQueries(queryClient)
			const previous = snapshotPostQueries(queryClient)

			if (userId) {
				updatePostInCaches(queryClient, id, post => ({
					...post,
					likes: toggleUserId(post.likes, userId),
				}))
			}

			return { previous }
		},
		onError: (_error, _id, context) => {
			restorePostQueries(queryClient, context?.previous)
			showError('Something went wrong when trying to like post. Please try again.')
		},
		onSuccess: async ({ id, post }) => {
			// Replace the optimistic value with the copy saved by the server.
			if (post?._id) {
				updatePostInCaches(queryClient, id, () => post)
			}

			await invalidatePost(queryClient, id)
		},
	})
}

export const useSavePost = () => {
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: async (id: string) => {
			try {
				const { data } = await savePost(id)

				return { id, post: data as PostI }
			} catch (err) {
				console.error(err)
				throw err
			}
		},
		onMutate: async (id: string) => {
			const userId = getCurrentUserId()

			await cancelPostQueries(queryClient)
			const previous = snapshotPostQueries(queryClient)

			if (userId) {
				updatePostInCaches(queryClient, id, post => ({
					...post,
					saves: toggleUserId(post.saves, userId),
				}))

				// Remove unsaved posts from the saved list right away.
				queryClient.setQueriesData({ queryKey: ['savedPostsQuery'] }, (old: any) =>
					old?.data
						? {
								...old,
								data: old.data.filter((post: PostI) => post?.saves?.includes(userId)),
						  }
						: old
				)
			}

			return { previous }
		},
		onError: (_error, _id, context) => {
			restorePostQueries(queryClient, context?.previous)
			showError('Something went wrong when trying to save post. Please try again.')
		},
		onSuccess: async ({ id, post }) => {
			// Replace the optimistic value with the copy saved by the server.
			if (post?._id) {
				updatePostInCaches(queryClient, id, () => post)
			}

			// Also refreshes the saved list when a new post is saved.
			await invalidatePost(queryClient, id)
		},
	})
}

export const useAddComment = () => {
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: async ({ id, value }: AddCommentParams) => {
			try {
				await addComment(id, value)
				showSuccess('Comment successfully added.')

				return { id }
			} catch (err) {
				console.error(err)
				throw err
			}
		},
		onSuccess: async ({ id }) => {
			await invalidatePost(queryClient, id)
		},
		onError: () => {
			showError('Something went wrong when trying to add comment. Please try again.')
		},
	})
}

export const useDeleteComment = () => {
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: async ({ id, commentId }: DeleteCommentParams) => {
			try {
				await deleteComment(id, commentId)
				showSuccess('Comment successfully deleted.')

				return { id }
			} catch (err) {
				console.error(err)
				throw err
			}
		},
		onSuccess: async ({ id }) => {
			await invalidatePost(queryClient, id)
		},
		onError: () => {
			showError('Something went wrong when trying to delete comment. Please try again.')
		},
	})
}
