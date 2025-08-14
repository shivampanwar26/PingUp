import fs from "fs";
import Post from "../models/Post.js";
import User from "../models/User.js";
import imagekit from "../configs/imageKit.js";

// Add Post
export const addPost = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { content, post_type } = req.body;
    const images = req.files

    let image_urls = []

    if(images.length){
      image_urls = await Promise.all(
        images.map(async (image) => {
          const buffer = fs.readFileSync(image.path)
          const response = await imagekit.upload({
                file: buffer,
                fileName: image.originalname, 
                folder: "posts"
            })
            const url = imagekit.url({
            path: response.filePath,
            transformation:[
                {quality:'auto'},
                {format:'webp'},
                {width:'1280'}
            ]
            })
            return url
        })
      )
    }

    await Post.create({
        user: userId,
        content,
        post_type,
        image_urls
    })
    res.json({success:true, message:'Post created successfully'})

  } catch (error) {
    console.error('Error creating post:', error)
    res.json({
      success: false,
      error: error.message
    })
  }
}

//Get posts
export const getFeedPosts = async (req, res) => {
  try {
    const { userId } = req.auth();
    const user = await User.findById(userId)

    const userIds = [userId, ...user.connections, ...user.following]
    const posts = await Post.find({user:{$in:userIds}}).populate('user').sort({createdAt:-1})
    res.json({success:true, posts})

  } catch (error) {
    console.error('Error creating post:', error)
    res.json({
      success: false,
      error: error.message
    })
  }
}
//Like post
export const likePost = async (req, res) => {
  try {
    const { userId } = req.auth();
    const {postId} = req.body;
    const post = await Post.findById(postId)
    if(post.likes_count.includes(userId)){
        post.likes_count = post.likes_count.filter(user=> user!== userId)
        await post.save();
        return res.json({success:true, message:'Post unliked.'})
    }else{
        post.likes_count.push(userId);
        await post.save();
        return res.json({success:true, message:'Post liked.'})
    }
    res.json({success:true, posts})

  } catch (error) {
    console.error('Error creating post:', error)
    res.json({
      success: false,
      error: error.message
    })
  }
}