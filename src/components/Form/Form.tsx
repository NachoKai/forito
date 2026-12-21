import {
	Button,
	Drawer,
	DrawerCloseButton,
	DrawerContent,
	DrawerOverlay,
} from '@chakra-ui/react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { firebaseApp } from '../../firebaseApp'
import { useCreatePost, usePost, useUpdatePost } from '../../hooks/data/posts'
import { useImage } from '../../hooks/useImage'
import { usePrivacy } from '../../hooks/usePrivacy'
import { usePostsStore } from '../../state/postsStore'
import { calculateValidTags } from '../../utils/calculateValidTags'
import { getUserLocalStorage } from '../../utils/getUserLocalStorage'
import { isEmpty } from '../../utils/isEmpty'
import { FormBody } from './FormBody'
import { FormFooter } from './FormFooter'
import { FormHeader } from './FormHeader'

const initialState = {
	title: '',
	message: '',
	tags: [],
	selectedFile: { url: null, name: null, id: null },
	privacy: 'public',
	alt: '',
}

interface FormProps {
	isOpen: boolean
	onOpen: () => void
	onClose: () => void
}

export const Form = ({ isOpen, onOpen, onClose }: FormProps) => {
	const { currentId, setCurrentId } = usePostsStore()
	const { post } = usePost(currentId)
	const { mutateAsync: createPost } = useCreatePost()
	const { mutateAsync: updatePost } = useUpdatePost()
	const btnRef = useRef(null)
	const user = getUserLocalStorage()
	const [postData, setPostData] = useState<any>(initialState)
	const areValidTags = calculateValidTags(postData?.tags)
	const isSubmitDisabled =
		isEmpty(postData?.title) || isEmpty(postData?.message) || !areValidTags
	const { privacy, setPrivacy, handlePrivacy } = usePrivacy(postData, setPostData)
	const { onImageUpload, handleRemoveImage, images, setImages } = useImage(
		postData,
		setPostData
	)

	const handleClear = useCallback(() => {
		setCurrentId(null)
		setImages([])
		setPrivacy('public')
		setPostData(initialState)
	}, [setCurrentId, setImages, setPrivacy])

	const handleSubmit = async () => {
		try {
			if (postData?.selectedFile?.id) {
				const imageCollectionRef = firebaseApp
					.firestore()
					.collection(process.env.REACT_APP_IMAGE_COLLECTION_NAME || '')

				await imageCollectionRef.doc(postData?.selectedFile?.id).set({
					url: postData?.selectedFile?.url,
					name: postData?.selectedFile?.name,
					id: postData?.selectedFile?.id,
				})
			}

			const userName = user?.result?.name
			const normalizedTags = (postData?.tags || [])
				.map((tag: string) => tag.trim())
				.filter(Boolean)
			const basePost = {
				title: postData?.title?.trim(),
				message: postData?.message?.trim(),
				tags: normalizedTags,
				selectedFile: postData?.selectedFile || { url: null, name: null, id: null },
				privacy: postData?.privacy || 'public',
				// The API validates `alt` as a non-empty string on update.
				alt: postData?.alt?.trim() || postData?.title?.trim(),
				name: userName,
			}

			if (currentId === null) {
				await createPost(basePost)
			} else {
				// Send only fields accepted by the API update DTO.
				await updatePost({
					id: currentId,
					post: {
						...basePost,
						creator: postData?.creator,
						likes: postData?.likes || [],
						saves: postData?.saves || [],
						comments: postData?.comments || [],
						createdAt: postData?.createdAt,
					},
				})
			}

			handleClear()
			onClose()
		} catch (err) {
			console.error(err)
		}
	}

	const handleChange = useCallback(
		(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
			setPostData({ ...postData, [e.target.name]: e.target.value })
		},
		[postData]
	)

	const handleCreatePost = () => {
		handleClear()
		onOpen()
	}

	useEffect(() => {
		if (!post) return

		setImages(post?.selectedFile?.url ? [{ data_url: post?.selectedFile?.url }] : [])
		setPrivacy(post?.privacy)
		setPostData(post)
	}, [post, setImages, setPrivacy])

	if (!user?.result?.name) return null

	return (
		<>
			<Button
				ref={btnRef}
				className='button'
				display={{ sm: 'none', md: 'flex', lg: 'flex', xl: 'flex' }}
				size='sm'
				onClick={handleCreatePost}
			>
				Create Post
			</Button>
			<Button
				ref={btnRef}
				className='button'
				display={{ sm: 'flex', md: 'none', lg: 'none', xl: 'none' }}
				size='sm'
				onClick={handleCreatePost}
			>
				Create
			</Button>
			<Drawer
				finalFocusRef={btnRef}
				isOpen={isOpen}
				placement='right'
				size='md'
				onClose={onClose}
			>
				<DrawerOverlay bg='blackAlpha.300' />
				<DrawerContent bg='primary_100_900' className='form'>
					<DrawerCloseButton />
					<FormHeader currentId={currentId} />

					<FormBody
						areValidTags={areValidTags}
						handleChange={handleChange}
						handlePrivacy={handlePrivacy}
						handleRemoveImage={handleRemoveImage}
						images={images}
						postData={postData}
						privacy={privacy}
						setPostData={setPostData}
						onImageUpload={onImageUpload}
					/>

					<FormFooter
						handleClear={handleClear}
						handleSubmit={handleSubmit}
						isSubmitDisabled={isSubmitDisabled}
					/>
				</DrawerContent>
			</Drawer>
		</>
	)
}
