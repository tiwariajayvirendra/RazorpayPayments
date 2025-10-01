const express = require('express');
const Razorpay = require('razorpay');
const dotenv = require("dotenv");
const path = require('path');
const crypto = require("crypto");

// Configuration
dotenv.config();

const app = express();
app.set("view engine", "ejs");

// Middleware
app.use(express.json());
app.use(express.static("public"));

// Razorpay instance
const razorpayInstance = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// Routes
app.get("/", (req, res) => {
    res.render("index", {
        key: process.env.RAZORPAY_KEY_ID,
    });
});

// Create Order Route
app.post("/create-order", async (req, res) => {
    try {
        const options = {
            amount: req.body.amount * 100,
            currency: "INR",
            receipt: "receipt_" + Date.now(),
        };
        const order = await razorpayInstance.orders.create(options);
        res.json(order);
    } catch (err) {
        res.status(500).send({ error: err.message });
    }
});

// Verify Payment
app.post("/verify-payment", (req, res) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
        const secret = process.env.RAZORPAY_KEY_SECRET;
        const body = razorpay_order_id + "|" + razorpay_payment_id;

        const expectedSignature = crypto
            .createHmac("sha256", secret)
            .update(body.toString())
            .digest("hex");

        if (expectedSignature === razorpay_signature) {
            res.status(200).json({ status: "ok" });
            console.log("✅ Payment verification successful");
        } else {
            res.status(400).json({ status: "verification_failed" });
            console.log("❌ Payment verification failed");
        }
    } catch (err) {
        res.status(500).send({ error: err.message });
    }
});

// Success Page
app.get("/payment-success", (req, res) => {
    res.sendFile(path.join(__dirname, 'views/success.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Server running at http://localhost:${PORT}`));
