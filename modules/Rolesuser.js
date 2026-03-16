import mongoose from "mongoose";

const rolesUserSchema = new mongoose.Schema({
  role: { type: String, required: true },
  description: { type: String, default: "" },
  status: { type: String, required: true },
  canCreate: { type: Boolean, default: false },
  canRead: { type: Boolean, default: true },
  canUpdate: { type: Boolean, default: false },
  canDelete: { type: Boolean, default: false },
});

const RolesUser = mongoose.model("RolesUser", rolesUserSchema);

export default RolesUser;