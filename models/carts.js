const mongoose=require("mongoose");
const {Schema}=mongoose;
const User=require("./user.js");
const Product=require("./products.js");

const cartSchema=new Schema({
  user:{
    type:Schema.Types.ObjectId,
    ref:"User", required:true, index:true
  },
  items:[
    {
      product:{
        type:Schema.Types.ObjectId,
        ref:"Product", required:true
      },
      quantity:{
        type:Number,
        default:1,
        min:1,
        max:7, validate:{validator:Number.isInteger,message:"Quantity must be a whole number."}
      }
    }
  ]
});

module.exports=mongoose.model("Cart",cartSchema);