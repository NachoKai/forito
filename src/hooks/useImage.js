import { useState } from 'react'

import { api } from '../api/api'
import { usePostsStore } from '../state/postsStore'
import { showError } from '../utils/showError'

export const useImage = (postData, setPostData) => {
	const [images, setImages] = useState([])
	const { showLoading, hideLoading } = usePostsStore()

	const onImageUpload = async imageList => {
		try {
			showLoading()
			setImages(imageList)

			const imageFile = imageList?.[0]?.file

			if (!imageFile) {
				setPostData({
					...postData,
					selectedFile: { url: null, name: null, id: null },
				})

				return
			}

			const formData = new FormData()

			formData.append('file', imageFile)

			// The server stores images in ImageKit. Use a longer timeout because
			// the free server instance can take a while to wake up.
			const response = await api.post('/uploads', formData, { timeout: 90_000 })
			const uploaded = response?.data?.data || response?.data

			if (!uploaded?.url) {
				throw new Error('Upload response has no image URL')
			}

			setPostData({
				...postData,
				selectedFile: {
					url: uploaded.url,
					name: uploaded.name || imageFile.name,
					id: uploaded.id,
				},
			})
		} catch (err) {
			showError('Something went wrong when trying to upload image. Please try again.')
			console.error(err)
			throw err
		} finally {
			hideLoading()
		}
	}

	const handleRemoveImage = () => {
		setPostData({
			...postData,
			selectedFile: {
				url: null,
				name: null,
				id: null,
			},
		})
		setImages([])
	}

	return { onImageUpload, handleRemoveImage, images, setImages }
}
