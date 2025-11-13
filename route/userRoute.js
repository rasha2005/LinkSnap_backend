import express from "express";
const userRouter = express();
import { registerUser ,loginUser , verifyEmail , createShortUrl ,getUrlById} from "../controller/userController.js";
import Auth from "../service/auth.js";


userRouter.post('/register' , registerUser );
userRouter.post('/login' , loginUser );
userRouter.post('/url' ,Auth, createShortUrl );
userRouter.patch('/verify-email', verifyEmail);
userRouter.get('/my-urls',Auth,getUrlById);


export default userRouter;