import express from "express";
import { redirectUrl } from "../controller/userController.js";

const redirectRouter = express.Router();

redirectRouter.get("/:shortId", redirectUrl);

export default redirectRouter;
