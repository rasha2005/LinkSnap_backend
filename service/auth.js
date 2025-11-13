import jwt from "jsonwebtoken";


export default function Auth(req,res,next) {
    const authHeader = req.headers.authorization;
    const authToken = authHeader?.split(" ")[1];
    if (!authToken) {
        return res.status(401).json({ message: "Unauthorized access" });
      }
      try {
        const verifiedToken = jwt.verify(authToken, process.env.JWT_SECRET);
        console.log("verifiedToken",verifiedToken)
        req.user = verifiedToken;
        next();
      } catch (err) {
        if (err.name !== "TokenExpiredError") {
          return res.status(401).json({ message: "Invalid token" });
        }
  
        console.log("⚠️ Access token expired, checking refresh token...");
  
        const refreshToken = req.cookies.refreshToken;
        if (!refreshToken) {
          return res.status(401).json({ message: "Session expired, please login again" });
        }
  
        try {
          const decodedRefresh = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  
          const newAccessToken = jwt.sign(
            { id: decodedRefresh.id },
            process.env.JWT_SECRET,
            { expiresIn: "15m" }
          );
  
          // ✅ Add token to response header so frontend can store it again
          res.setHeader("x-new-access-token", newAccessToken);
  
          req.user = decodedRefresh;
          return next();
        } catch (refreshErr) {
          return res.status(401).json({ message: "Invalid refresh token, please login again" });
        }
      }
     
}