import mongoose, { Schema, Document } from "mongoose";

// Category directory: the English `name` is the key products reference in
// their categories array (code keeps English, UI shows Persian). Seeded on
// boot by utils/seedCategories.ts and editable from the admin panel later.
interface ICategory extends Document {
  name: string;
  nameFa: string;
}

const categorySchema: Schema = new Schema({
  name: { type: String, required: true, unique: true },
  nameFa: { type: String, required: true },
});

const Category = mongoose.model<ICategory>("Category", categorySchema);
export default Category;