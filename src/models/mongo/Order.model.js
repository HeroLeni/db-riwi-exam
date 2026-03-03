const mongoose = require('mongoose');

const CustomerSnapshotSchema = new mongoose.Schema(
  {
    customer_id: {
      type:    Number,
      default: null,
    },
    full_name: {
      type:     String,
      required: [true, 'customer full_name is required'],
      trim:     true,
    },
    email: {
      type:     String,
      required: [true, 'customer email is required'],
      trim:     true,
      lowercase: true,
    },
  },
  { _id: false } 
);

const OrderItemSchema = new mongoose.Schema(
  {
    sku: {
      type:     String,
      required: [true, 'item sku is required'],
      trim:     true,
      uppercase: true,
    },
    product_name: {
      type:     String,
      required: [true, 'item product_name is required'],
      trim:     true,
    },
    category: {
      type:    String,
      default: null,
      trim:    true,
    },
    quantity: {
      type:     Number,
      required: [true, 'item quantity is required'],
      min:      [1, 'quantity must be at least 1'],
    },
    unit_price: {
      type:     Number,
      required: [true, 'item unit_price is required'],
      min:      [0, 'unit_price cannot be negative'],
    },
    subtotal: {
      type:     Number,
      required: [true, 'item subtotal is required'],
      min:      [0, 'subtotal cannot be negative'],
    },
  },
  { _id: false } 
);


const OrderSchema = new mongoose.Schema(
  {
    transaction_ref: {
      type:     String,
      required: [true, 'transaction_ref is required'],
      unique:   true,
      trim:     true,
      index:    true,
    },

    order_date: {
      type:     Date,
      required: [true, 'order_date is required'],
      index:    true,
    },

    status: {
      type:     String,
      required: [true, 'status is required'],
      enum:     {
        values:  ['pending', 'completed', 'cancelled'],
        message: 'status must be pending, completed or cancelled',
      },
      default: 'pending',
    },

    customer: {
      type:     CustomerSnapshotSchema,
      required: [true, 'customer snapshot is required'],
    },

    items: {
      type:     [OrderItemSchema],
      required: true,
      validate: {
        validator: (arr) => arr.length > 0,
        message:   'Order must have at least one item',
      },
    },

    total_amount: {
      type:    Number,
      default: 0,
      min:     [0, 'total_amount cannot be negative'],
    },

    created_at: {
      type:    Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
    collection: 'orders',
    versionKey: false,
  }
);

OrderSchema.index({ 'customer.email':    1 });
OrderSchema.index({ 'customer.customer_id': 1 });
OrderSchema.index({ order_date: -1 });
OrderSchema.index({ status: 1 });

OrderSchema.pre('save', function (next) {
  if (this.items && this.items.length > 0) {
    this.total_amount = this.items.reduce(
      (sum, item) => sum + (item.subtotal || 0),
      0
    );
  }
  next();
});

OrderSchema.virtual('total_items').get(function () {
  return this.items.reduce((sum, item) => sum + item.quantity, 0);
});

module.exports = mongoose.model('Order', OrderSchema);