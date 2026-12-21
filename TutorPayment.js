const mongoose = require("mongoose");

// Paystack payments for tutor credits. Credits are added once, when the payment is confirmed.
const TutorPaymentSchema = new mongoose.Schema({
    reference: { type: String, required: true, unique: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    studentName: { type: String, default: "" },
    email: { type: String, default: "" },
    credits: { type: Number, required: true },
    amountKobo: { type: Number, required: true },
    status: { type: String, enum: ["pending", "paid", "failed"], default: "pending", index: true },
    paidAt: { type: Date, default: null },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("TutorPayment", TutorPaymentSchema);
