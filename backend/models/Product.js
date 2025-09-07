const mongoose = require('mongoose');

// Product schema cloned in style/structure from Service schema
const productSchema = new mongoose.Schema({
	vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
	name: { type: String, required: true },
	category: { type: String, required: true },
	price: { type: Number, required: true },
	description: { type: String, required: true },
	location: { type: String, required: true },
	image: { type: String, required: true },
	gallery: [{ type: String }],
	stock: { type: Number, required: true, default: 0 }, // available pieces
	deliveryFee: { type: Number }, // optional for now
	// You can add later: brand, tags, status, salePrice, startDate/endDate, slots etc.
}, { timestamps: true });
	
	

module.exports = mongoose.model('Product', productSchema);
