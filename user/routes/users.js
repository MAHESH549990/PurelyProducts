const express = require("express");
const renderPage=require("../../utils/renderPage.js");
const router=express.Router({mergeParams:true});
const User = require("../../models/user.js");
const passport=require("passport");
const asyncWrap=require("../../utils/asyncWrap.js");
const Delivery = require("../../models/delivery.js");
const {isLoggedIn, isAddress}=require("../userMiddleware.js");

//for storing the file data 
const multer = require("multer");
const cloudinary = require("../../cloudConfig.js");
const { Readable } = require("stream");
const crypto=require("node:crypto");
const validateRequest=require("../../utils/validateRequest.js");
const {signupSchema,loginSchema,addressSchema,deliveryApplicationSchema}=require("../../schema.js");
const rateLimit=require("express-rate-limit");
const authLimiter=rateLimit({windowMs:15*60*1000,limit:10,standardHeaders:"draft-8",legacyHeaders:false,message:{error:"Too many sign-in attempts. Please wait 15 minutes and try again."}});

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    fileFilter:(req,file,done)=>["application/pdf","image/jpeg","image/png","image/webp"].includes(file.mimetype)?done(null,true):done(new Error("Upload a PDF, JPG, PNG, or WEBP licence."))
});

//login,register route

router.get("/signup", (req, res) => {
  renderPage(req,res,"userLogin/signup.ejs");
});

router.post("/signup",authLimiter,validateRequest(signupSchema),asyncWrap(async(req,res,next)=>{
  try{
   let {username,email,password}=req.body;
   let newUser=new User({
    username:username,
    email:email
   });
   let registerdUser=await User.register(newUser,password);
   req.login(registerdUser,(err)=>{
    if(err){
      return next(err);
    }
    req.flash("success","Welcome to PurelyProducts");
   res.redirect("/users/dashboard");
   });
  }
  catch(err){
    req.flash("error",err.message);
    res.redirect("/users/signup");
  }
}));


router.get("/login", (req, res) => {
  renderPage(req,res,"userLogin/login.ejs");
});

router.post("/login",
  authLimiter,
  validateRequest(loginSchema),
  passport.authenticate("local",{
    failureRedirect:"/users/login",
    failureFlash:true
  }),
  asyncWrap(async(req,res)=>{
     if(req.user.role=="admin"){
     req.flash("success","Welcome Admin back! to PurelyProducts");
     res.redirect("/admin");
     }
     else if(req.user.role=="delivery"){
      req.flash("success","Welcome Delivery Partner back! to PurelyProducts");
      res.redirect("/delivery");
     }
     else{
        req.flash("success","Welcome back! to PurelyProducts");
      res.redirect("/users/dashboard");
     }
}));

router.get("/logout",(req,res,next)=>{
  req.logout((err)=>{
     if(err){
          return next(err);
     }
     req.flash("success","You're logged out");
     res.redirect("/users/dashboard");
  });
});

//profile
router.get("/profile/location",isLoggedIn,(req,res)=>{
  renderPage(req,res,"routes/userAddress.ejs");
});

router.post("/profile",isLoggedIn,validateRequest(addressSchema),asyncWrap(async(req,res)=>{
    let {state,city,location}=req.body;
    if(!String(state||"").trim()||!String(city||"").trim()||!String(location||"").trim()){
      req.flash("error","Enter your state, city, and street address.");
      return res.redirect("/users/profile/location");
    }
    let id=req.user._id;
    let Useraddress=await User.findById(id);
    Useraddress.address.push({
      country:"India",
      state:state,
      city:city,
      location:location
    });
    await Useraddress.save();
    req.flash("success","Address added successfully");
    res.redirect("/users/profile");
}));

//Update route
router.get("/profile/:id/update",isLoggedIn,asyncWrap(async(req,res)=>{
  let {id}=req.params;
  let us=await User.findById(req.user._id);
  let user=us?.address?.id(id);
  if(!user){
    req.flash("error","That saved address could not be found.");
    return res.redirect("/users/profile");
  }
  renderPage(req,res,"routes/updateAddress.ejs",{user,id});
}));

router.put("/profile/:id/update",isLoggedIn,validateRequest(addressSchema),asyncWrap(async(req,res)=>{
  let {id}=req.params;
  let {state,city,location}=req.body;
  let us=await User.findById(req.user._id);
  let address=us?.address?.id(id);
  if(!address){
    req.flash("error","That saved address could not be found.");
    return res.redirect("/users/profile");
  }
  if(!String(state||"").trim()||!String(city||"").trim()||!String(location||"").trim()){
    req.flash("error","Enter your state, city, and street address.");
    return res.redirect(`/users/profile/${id}/update`);
  }
  address.state=String(state).trim();
  address.city=String(city).trim();
  address.location=String(location).trim();
  address.country="India";
  await us.save();
  req.flash("success","Address updated successfully.");
  res.redirect("/users/profile");
}));

router.delete("/profile/:id",isLoggedIn,asyncWrap(async(req,res)=>{
  let {id}=req.params;
  let us=await User.findById(req.user._id);
  let address=us.address;
  let newAddress=address.filter((item)=>{
    return item._id!=id;
  });
  us.address=newAddress;
  await us.save();
  req.flash("success","Address Deleted");
  res.redirect("/users/profile");
}));

router.get("/profile",isLoggedIn,asyncWrap(async(req,res)=>{
  const user=req.user;
  const account=await User.findById(req.user._id).select("address").lean();
  const deliveryApplication=await Delivery.findOne({user:req.user._id})
    .select("applicationStatus createdAt reviewedAt phone vehicleNumber experience address")
    .lean();
  renderPage(req,res,"routes/profile.ejs",{
    user,
    Useraddress:account?.address||[],
    deliveryApplication,
    mapToken:process.env.MAP_TOKEN||""
  });
}));



router.get("/updatePassword", (req, res) => {
  renderPage(req,res,"userLogin/forgetPass.ejs");
});

router.get("/dashboard", (req, res) => {
    renderPage(req,res,"routes/userDashboard.ejs");
});

router.get("/profile/request/delivery",isAddress,isLoggedIn,asyncWrap(async(req,res)=>{
  const existingApplication=await Delivery.exists({user:req.user._id});
  if(existingApplication){
    req.flash("error","You have already submitted a delivery partner application.");
    return res.redirect("/users/profile");
  }
  renderPage(req,res,"routes/deliveryRequest.ejs");
}));

router.post(
    "/profile/request/delivery",
    isLoggedIn,
    isAddress,
    upload.single("licenseImage"),
    validateRequest(deliveryApplicationSchema),
    asyncWrap(async (req, res) => {
        let uploadedFile;

        try {
            // 1. Check whether this user has already applied
            const existingApplication = await Delivery.findOne({
                user: req.user._id
            });

            if (existingApplication) {
                req.flash(
                    "error",
                    "Your delivery partner application has already been submitted."
                );
                return res.redirect("/users/profile");
            }

            // 2. Check uploaded file
            if (!req.file) {
                req.flash("error", "Please upload your driving licence.");
                return res.redirect("/users/profile/request/delivery");
            }

            const allowedTypes = [
                "application/pdf",
                "image/jpeg",
                "image/png",
                "image/webp"
            ];

            if (!allowedTypes.includes(req.file.mimetype)) {
                req.flash(
                    "error",
                    "Invalid file type. Upload a PDF, JPG, PNG, or WEBP file."
                );
                return res.redirect("/users/profile/request/delivery");
            }

            const licenseFormatByMime={
                "application/pdf":"pdf",
                "image/jpeg":"jpg",
                "image/png":"png",
                "image/webp":"webp"
            };
            const licenseFormat=licenseFormatByMime[req.file.mimetype];
            const licensePublicId=`${Date.now()}-${crypto.randomBytes(8).toString("hex")}.${licenseFormat}`;

            const {
                phone,
                experience,
                address,
                vehicleNumber,
                licenseNumber
            } = req.body;

            // 3. Upload the licence to Cloudinary
            const result = await new Promise((resolve, reject) => {
                const stream = cloudinary.uploader.upload_stream(
                    {
                        folder: "purelyproducts/delivery-licenses",
                        public_id:licensePublicId,
                        resource_type: "raw",
                        type: "authenticated"
                    },
                    (error, result) => {
                        if (error) return reject(error);
                        resolve(result);
                    }
                );

                Readable.from(req.file.buffer).pipe(stream);
            });

            uploadedFile = result;

            // 4. Save the application in MongoDB
            await Delivery.create({
                user: req.user._id,
                phone,
                experience,
                address,
                vehicleNumber,
                licenseNumber,
                licenseImage: {
                    url: result.secure_url,
                    filename: req.file.originalname,
                    publicId: result.public_id,
                    format: licenseFormat,
                    contentType: req.file.mimetype
                },
                applicationStatus: "pending"
            });

            req.flash(
                "success",
                "Your delivery partner application has been submitted successfully!"
            );

            return res.redirect("/users/profile");

        } catch (err) {
            console.error("Delivery application error:", err);

            // 5. Clean up Cloudinary file if saving failed
            if (uploadedFile?.public_id) {
                try {
                    await cloudinary.uploader.destroy(
                        uploadedFile.public_id,
                        {
                            resource_type: "raw",
                            type: "authenticated"
                        }
                    );
                } catch (cleanupError) {
                    console.error(
                        "Cloudinary cleanup failed:",
                        cleanupError
                    );
                }
            }

            // Handle duplicate-key errors if a unique index exists
            if (err.code === 11000) {
                req.flash(
                    "error",
                    "Your delivery partner application has already been submitted."
                );
                return res.redirect("/users/profile");
            }

            req.flash(
                "error",
                "Unable to submit your application. Please try again."
            );

            return res.redirect("/users/profile/request/delivery");
        }
    })
);
module.exports=router;

