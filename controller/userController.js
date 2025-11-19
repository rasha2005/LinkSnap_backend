import nodemailer from "nodemailer";
import jwt from "jsonwebtoken";
import User from "../model/User.js";
import Url from "../model/Url.js";
import bcrypt from "bcrypt";
import { nanoid } from "nanoid";
import { Resend } from "resend";

export const registerUser = async (req, res) => {
  try {
    console.log("Register API hit");

    const data = req.body.data;
    const { email, phone, password } = data;

 
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

 
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      email,
      phone,
      password: hashedPassword,
      isVerifed: false,
    });

    const savedUser = await user.save();

    const token = jwt.sign(
      { userId: savedUser._id },
      process.env.JWT_SECRET,
      { expiresIn: "5m" }
    );

    const verifyLink = `${process.env.FRONT_URL}/verify-email?token=${token}`;


    try {
      const resend = new Resend(process.env.RESEND_API_KEY);

      await resend.emails.send({
        from: "LinkSnap <onboarding@resend.dev>",
        to: email,
        subject: "Verify your Email",
        html: `
          <p>Click below to verify your account:</p>
          <a href="${verifyLink}" 
             style="padding: 10px 15px; background: #4f46e5; color: white; text-decoration: none; border-radius: 6px;">
             Verify Email
          </a>
          <p>Or open this link manually:<br>${verifyLink}</p>
        `,
      });
    } catch (err) {
      console.error("Email sending failed:", err);
      return res.status(500).json({ success: false, message: "Email sending failed" });
    }
    

    res.status(201).json({
      success: true,
      message: "Registration successful! Please check your email to verify your account.",
      userId: savedUser._id,
    });

  } catch (error) {
    console.error("Register Controller Error:", error);
    res.status(500).json({ message: error.message });
  }
};
  
  export const verifyEmail = async (req, res) => {
    try {
      const token = req.query.token;
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
     const user= await User.findByIdAndUpdate({_id:decoded.userId}, { isVerified: true });
     if(user){
  
       const token = jwt.sign(
         { id: user._id, email: user.email }, 
         process.env.JWT_SECRET,  
         { expiresIn:process.env.EXPIRES_IN}             
       );
      //  const refreshToken = jwt.sign(
      //   { id: user._id },
      //   process.env.JWT_REFRESH_SECRET,
      //   { expiresIn: "7d" } 
      // );
  
      // const isProduction = process.env.NODE_ENV === "production"

      // res.cookie("refreshToken", refreshToken, {
      //   httpOnly: true,
      //   secure: isProduction,
      //   sameSite: isProduction ? "none" : "lax",
      //   maxAge: 7 * 24 * 60 * 60 * 1000 
      // });
        res.status(200).json({ success: true, message: "Email verified successfully!",token })
    }
  
    } catch (error) {
      res.status(200).json({success:false, message: "Invalid or expired token" });
    }
  };
  
  
  export const loginUser = async (req, res) => {
      try {
        const data = req.body.data;
        const { email, password } = data;
    
        const user = await User.findOne({ email });
        if (!user) {
          return res.status(200).json({success:false, message: "Invalid email or password" });
        }
    
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
          return res.status(200).json({success:false, message: "Invalid email or password" });
        }
        if (!user.isVerified) {
          return res.status(200).json({
            success: false,
            message: "Email verify is not verified"
          });
        }
        const token = jwt.sign(
          { id: user._id, email: user.email }, 
          process.env.JWT_SECRET,  
          { expiresIn:process.env.EXPIRES_IN}             
        );
        const refreshToken = jwt.sign(
          { id: user._id },
          process.env.JWT_SECRET,
          { expiresIn: "7d" } 
        );
    
        const isProduction = process.env.NODE_ENV === "production"
  
        res.cookie("refreshToken", refreshToken, {
          httpOnly: true,
          secure: isProduction,
          sameSite: isProduction ? "none" : "lax",
          maxAge: 7 * 24 * 60 * 60 * 1000 
        });
    
        res.status(200).json({
          success:true,
          message: "Login successful",
          token,
          user: {
            email: user.email,
            
          },
          
        });
      } catch (error) {
        res.status(500).json({ message: error.message });
      }
    };


export const createShortUrl = async (req, res) => {
  try {
    const { longUrl } = req.body;
    const user = req.user;
 

    if (!longUrl) {
      return res.status(400).json({ success: false, message: "URL is required" });
    }

    const shortId = nanoid(7); 

    const newUrl = await Url.create({
      longUrl,
      shortId,
      userId: user.id
    });

    res.status(201).json({
      success: true,
      message: "URL shortened successfully",
      shortId
    });

  } catch (error) {
    console.log("Error shorting url:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

export const getUrlById = async (req, res) => {
  try {
    const user = req.user;

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 8;  

    const skip = (page - 1) * limit;

    const urls = await Url.find({ userId:user.id })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const totalUrls = await Url.countDocuments({ userId:user.id });
  const totalPages = Math.ceil(totalUrls / limit);

  return res.status(200).json({
    success: true,
    urls,
    totalPages,
    currentPage: page,
  });


  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};


export const redirectUrl = async (req, res) => {
  try {
    const { shortId } = req.params;

    const urlDoc = await Url.findOne({ shortId });
    if (!urlDoc) {
      return res.status(404).json({ message: "Short URL not found" });
    }

    urlDoc.clicks += 1;
    await urlDoc.save();

    return res.redirect(urlDoc.longUrl);

  } catch (error) {
    console.error("Redirect error:", error);
    res.status(500).json({ message: "Server error during redirect" });
  }
};
