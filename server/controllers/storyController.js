import fs from 'fs'
import imagekit from '../configs/imageKit.js';
import Story from '../models/Story.js';
import User from '../models/User.js';
import { inngest } from '../inngest/index.js';

export const addStory = async (req, res) => {
    try {
        const {userId} = req.auth()
        const {content, media_type, background_color} = req.body;
        const media = req.file
        let media_url = ''

        if(media_type === 'image' || media_type === 'video'){
            const buffer = fs.readFileSync(media.path)
            const response = await imagekit.upload({
                file: buffer,
                fileName: media.originalname,
            })
            media_url = response.url
        }
        const story = await Story.create({
            user: userId, 
            content,
            media_url,
            media_type,
            background_color
        })

        //schedule story deletion after 24 hrs
        await inngest.send({
            name:'app/story.delete',
            data: {storyId: story._id}
        })

        res.json({success:true})
    } catch (error) {
        console.log(err)
        res.json({ success:false, message: err.message })
    }
}

export const getStories = async (req, res) => {
    try {
        const {userId} = req.auth()
        const user = await User.findById(userId)

        const userIds = [userId, ...user.connections, ...user.following]
        const stories = await Story.find({
            user:{$in:userIds}
        }).populate('user').sort({createdAt : -1})
        res.json({success:true, stories})
    } catch (error) {
        console.log(err)
        res.json({ success:false, message: err.message })
    }
}