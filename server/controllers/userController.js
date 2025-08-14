import { response } from "express"
import imagekit from "../configs/imageKit.js"
import User from "../models/User.js"
import fs from 'fs'
import Connection from "../models/Connection.js"
import Post from "../models/Post.js"
import { inngest } from "../inngest/index.js"

export const getUserData = async (req, res) => {
    try{
        const {userId} = req.auth()
        const user = await User.findById(userId)
        if(!user){
            return res.json({
                success:false,
                message: "User not found."
            })
        }
        res.json({success:true, user})
    }catch(err){
        console.log(err)
        res.json({
                success:false,
                message: err.message
            })
    }
}

export const updateUserData = async (req, res) => {
    try{
        const {userId} = req.auth()
        let {username, bio, location, full_name} = req.body;
        const tempUser = await User.findById(userId)

        !username && (username = tempUser.username)

        if(tempUser.username != username){
            const user = await User.findOne({username})
            if(user){
                //username already taken
                username = tempUser.username
            }
        }

        const updatedData = {
            username, bio, location, full_name
        }

        const profile = req.files.profile && req.files.profile[0];
        const cover = req.files.cover && req.files.cover[0];
        
        if(profile){
            const buffer = fs.readFileSync(profile.path)
            const profileResponse = await imagekit.upload({
                file: buffer,
                fileName: profile.originalname, 
            })
            const profileUrl = imagekit.url({
            path: profileResponse.filePath,
            transformation:[
                {quality:',auto'},
                {format:'webp'},
                {width:'512'}
            ]
        })
        updatedData.profile_picture = profileUrl;
        }

        if(cover){
            const buffer = fs.readFileSync(cover.path)
            const response = await imagekit.upload({
                file: buffer,
                fileName: cover.originalname, 
            })
            const url = imagekit.url({
            path: response.filePath,
            transformation:[
                {quality:'auto'},
                {format:'webp'},
                {width:'1280'}
            ]
            })
            updatedData.cover_photo = url;
        }

        const user = await User.findByIdAndUpdate(userId, updatedData, {new:true})
        res.json({success:true, message:'Profile updated successfully.', user: user})
    }catch(err){
        console.log(err)
        res.json({
                success:false,
                message: err.message
            })
    }
}

// Find users using username, name, email, location
export const discoverUsers = async (req, res) => {
    try{
        const {userId} = req.auth()
        const {input} = req.body;
        const allUsers = await User.find({
            $or:[
                {username: new RegExp(input, 'i')},
                {email: new RegExp(input, 'i')},
                {full_name: new RegExp(input, 'i')},
                {location: new RegExp(input, 'i')},
            ]
        })
        const filteredUsers = allUsers.filter(user=> user._id != userId);
        res.json({success:true, users: filteredUsers})
    }catch(err){
        console.log(err)
        res.json({
                success:false,
                message: err.message
            })
    }
}

//Follow users
export const followUser = async (req, res) => {
    try{
        const {userId} = req.auth()
        const {id} = req.body;

        const user = await User.findById(userId);
        if(user.following.includes(id)){
            return res.json({ success:false, message: 'You are already following the user.'})
        }

        user.following.push(id);
        await user.save();
        
        const toUser = await User.findById(id);
        toUser.followers.push(userId);
        await toUser.save()
        
        res.json({success:true, message: 'You are now following this user.'})
    }catch(err){
        console.log(err)
        res.json({
                success:false,
                message: err.message
            })
    }
}

//Unollow user
export const unfollowUser = async (req, res) => {
    try{
        const {userId} = req.auth()
        const {id} = req.body;

        const user = await User.findById(userId);
        user.following = user.following.filter(user=> user!==id)
        await user.save();
        
        const toUser = await User.findById(id);
        toUser.followers = toUser.followers.filter(user=> user!== userId)
        await toUser.save()
        
        res.json({success:true, message: 'You have unfollowed this user.'})
    }catch(err){
        console.log(err)
        res.json({
                success:false,
                message: err.message
            })
    }
}

//Send connection request
export const sendConnectionRequest = async (req, res) => {
    try {
        const {userId} = req.auth()
        const {id} = req.body;

        //Check if user has sent more than 20 connection requests in last 24 hrs
        const last24hrs = new Date(Date.now() - 24*60*60*1000)
        const connectionRequests = await Connection.find({from_user_id: userId, createdAt:{$gt:last24hrs}})
        if(connectionRequests.length>=20){
            return res.json({success:false, message:'You have sent more than 20 requests in last 24 hours.'})
        }

        //Check if users are already connected
        const connection = await Connection.findOne({
            $or:[
                {from_user_id: userId, to_user_id: id},
                {from_user_id: id, to_user_id: userId}
            ]
        })

        if(!connection){
            const newConnection = await Connection.create({
                from_user_id: userId,
                to_user_id:id
            })

            await inngest.send({
                name: 'app/connection-request',
                data: {connectionId: newConnection._id}
            })

            return res.json({success:true, message:'Connection request sent successfully.'})
        }else if(connection && connection.status === 'accepted'){
            return res.json({success:false, message:'You are already connected to this user.'})
        }

        return res.json({success:false, message:'Connection request pending.'})
        
    } catch (error) {
        console.log(err)
        res.json({ success:false, message: err.message })
    }
}

//Get User Connections
export const getUserConnections = async (req, res) => {
    try {
        const {userId} = req.auth()
        const user = await User.findById(userId).populate('connections followers following')
        
        const connections = user.connections
        const followers = user.followers
        const following = user.following

        const pendingConnections = (await Connection.find({to_user_id: userId, status:'pending'}).populate('from_user_id')).map(connection=>connection.from_user_id)
        res.json({success:true, connections, followers, following, pendingConnections})
    } catch (error) {
        console.log(error)
        res.json({ success:false, message: error.message })
    }
}

//Accept connection request
export const acceptConnectionRequest = async (req, res) => {
    try {
        const {userId} = req.auth()
        const {id} = req.body;
        const connection = await Connection.findOne({from_user_id:id , to_user_id:userId})
        if(!connection){
            return res.json({success:false, message:'Connection not found.'})
        }
        const user = await User.findById(userId)
        user.connections.push(id);
        await user.save();
        const toUser = await User.findById(id)
        toUser.connections.push(userId);
        await toUser.save();

        connection.status = 'accepted';
        await connection.save();

        res.json({success:true, message:'Connection added successfully'})

    } catch (error) {
        console.log(err)
        res.json({ success:false, message: err.message })
    }
}

//Get user profiles
export const getUserProfile = async (req, res) => {
    try {
        const {profileId} = req.body
        const profile = await User.findById(profileId);
        if(!profile){
            return res.json({success:false, message:'User not found.'})
        }
        const posts = await Post.find({user:profileId}).populate('user')
        res.json({success:true, profile, posts})
    } catch (error) {
        console.log(error)
        res.json({ success:false, message: error.message })
    }
}