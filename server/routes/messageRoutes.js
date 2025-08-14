import express from "express";
import { getChatMessages, sendMessage, sseController } from "../controllers/messageController";
import { upload } from "../configs/multer";
import { protect } from "../middleware/auth";

const messageRouter = express.Router();

messageRouter.get('/:userId', sseController)
messageRouter.get('/send', upload.single('image'), protect, sendMessage);
messageRouter.post('/get', protect, getChatMessages)

export default messageRouter