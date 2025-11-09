import mongoose from "mongoose";

const UrlSchema = new mongoose.Schema(
  {
    longUrl: { type: String, required: true },
    shortId: { type: String, required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User_LinkSnap" },
    clicks: { type: Number, default: 0 }
  },
  { timestamps: true }
);

export default mongoose.model("Url", UrlSchema);