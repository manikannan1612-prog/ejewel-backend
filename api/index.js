const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.error(" MongoDB Error:", err.message));

const PORT = process.env.PORT || 5000;

// schemas 

const adminSchema = new mongoose.Schema(
  {
    adminName: String,
    adminPhone: String,
    password: String,
    role: String,
    branch: String,
    canEditGoldRate: { type: Boolean, default: true },
    price22k: Number,
    price24k: Number,
  },
  { collection: "admins" }
);
const Admin = mongoose.model("Admin", adminSchema);

const productSchema = new mongoose.Schema({
  productName: String,
  productWeight: Number,
  makingPercent: Number,
  mainImage: String,
  detailImages: [String],
  description: String,
  category: String
});
const Product = mongoose.model("Product", productSchema, "products");

const customerSchema = new mongoose.Schema({
  customerName: String,
  customerPhone: { type: String, unique: true },
  password: String,
  city: String,
  joinedDate: {
    type: String,
    default: new Date().toISOString().split("T")[0]
  }
});
const Customer = mongoose.model("Customer", customerSchema, "customers");

const orderSchema = new mongoose.Schema({
  customerPhone: String,
  customerName: String,
  productName: String,
  totalWeight: Number,
  finalPrice: Number,
  orderStatus: String,
  orderDate: { type: Date, default: Date.now }
});
const Order = mongoose.model("Order", orderSchema, "orders");

// order routes 

app.post("/api/orders/create", async (req, res) => {
  try {
    const {
      customerName,
      customerPhone,
      productName,
      totalWeight,
      finalPrice,
      orderDate
    } = req.body;

    const newOrder = new Order({
      customerName,
      customerPhone,
      productName,
      totalWeight,
      finalPrice,
      orderStatus: "Pending",
      orderDate: orderDate || new Date()
    });

    await newOrder.save();

    res.json({ success: true, order: newOrder });
  } catch (err) {
    res.status(500).json({ success: false });
  }
});

app.get("/api/orders/:customerPhone", async (req, res) => {
  const orders = await Order.find({
    customerPhone: req.params.customerPhone
  }).sort({ orderDate: -1 });

  res.json(orders);
});

// gold rate routes

app.get("/api/gold-rate", async (req, res) => {
  const admin = await Admin.findOne({
    price22k: { $ne: null }
  }).lean();

  if (!admin) return res.json({ price22k: 0, price24k: 0 });

  res.json({
    price22k: admin.price22k,
    price24k: admin.price24k
  });
});

app.put("/api/admin/update-gold-rate", async (req, res) => {
  const { price22k, price24k } = req.body;

  const updatedAdmin = await Admin.findOneAndUpdate(
    {},
    { price22k, price24k },
    { new: true, upsert: true }
  );

  res.json({
    success: true,
    price22k: updatedAdmin.price22k,
    price24k: updatedAdmin.price24k
  });
});

// product routes 


app.get("/api/products", async (req, res) => {
  try{
    const products = await Product.find();
  res.json(products);
    }
    catch(err){
      res.status(500).json({message:"server error"});

    }
});

// add products
app.post("/api/products", async (req, res) => {
  try {
    const {
      productName,
      productWeight,
      makingPercent,
      mainImage,
      description,
      category
    } = req.body;

    if (!productName || !productWeight || !category) {
      return res.status(400).json({
        success: false,
        message: "Required fields missing"
      });
    }

    const newProduct = new Product({
      productName,
      productWeight,
      makingPercent,
      mainImage,
      description,
      category
    });

    await newProduct.save();

    res.json({
      success: true,
      message: "Product added successfully",
      product: newProduct
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
});

// admin routes

app.post("/api/admin/login", async (req, res) => {
  const { adminPhone, password } = req.body;

  const admin = await Admin.findOne({ adminPhone });
  if (!admin || admin.password !== password) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  res.json({
    success: true,
    admin: {
      adminName: admin.adminName,
      role: admin.role,
      branch: admin.branch,
      canEditGoldRate: admin.canEditGoldRate
    }
  });
});

// customer routes 

app.post("/api/customer/login", async (req, res) => {
  const { customerPhone, password } = req.body;

  const customer = await Customer.findOne({ customerPhone });
  if (!customer || customer.password !== password) {
    return res.status(401).json({ message: "Invalid login" });
  }

  res.json({
    success: true,
    customer
  });
});

app.post("/api/customer/signup", async (req, res) => {
  const { customerName, customerPhone, password, city } = req.body;

  const exists = await Customer.findOne({ customerPhone });
  if (exists) {
    return res.status(409).json({ message: "Phone already exists" });
  }

  const newCustomer = new Customer({
    customerName,
    customerPhone,
    password,
    city
  });

  await newCustomer.save();
  res.json({ success: true });
});

//    // admin orders fetch 

app.get("/api/admin/orders", async (req, res) => {
  const orders = await Order.find().sort({ orderDate: -1 });
  res.json(orders);
});
 
app.listen(PORT, () =>
  console.log(`🚀 Server running on port ${PORT}`)
);