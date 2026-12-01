const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const express = require("express");
const path = require("path");
const methodOverride = require("method-override");
const flash=require("connect-flash");
const session=require("express-session");
const {MongoStore}=require("connect-mongo");
const passport=require("passport");
const mongoose=require("mongoose");
const helmet=require("helmet");
// The local Windows DNS resolver on this machine refuses SRV queries used by
// Atlas mongodb+srv URIs. Use a public resolver locally; hosted Linux keeps
// its platform-provided resolver.
if (process.platform === "win32") {
  require("node:dns").setServers(["8.8.8.8", "8.8.4.4"]);
}
const LocalStrategy=require("passport-local");
const User=require("./models/user.js");
const Product=require("./models/products.js");
const ExpressError=require("./utils/ExpressError.js");
const renderPage=require("./utils/renderPage.js");
require("dotenv").config();

const app = express();
app.set("trust proxy", 1);

const sessionSecret=process.env.SECRET||process.env.SESSION_SECRET;
if(!sessionSecret){
  throw new Error("Set SECRET (or SESSION_SECRET) in the environment before starting PurelyProducts.");
}

// Middleware
app.use(helmet({
  contentSecurityPolicy:{
    directives:{
      defaultSrc:["'self'"],
      scriptSrc:["'self'","https://api.mapbox.com"],
      styleSrc:["'self'","'unsafe-inline'","https://fonts.googleapis.com","https://api.mapbox.com"],
      imgSrc:["'self'","data:","blob:","https:"],
      connectSrc:["'self'","https://api.mapbox.com","https://events.mapbox.com"],
      fontSrc:["'self'","data:","https://fonts.gstatic.com","https://api.mapbox.com"],
      workerSrc:["'self'","blob:"],
      objectSrc:["'none'"],
      frameAncestors:["'none'"],
      baseUri:["'self'"],
      formAction:["'self'"],
      upgradeInsecureRequests:null
    }
  },
  crossOriginEmbedderPolicy:false
}));
app.use(express.urlencoded({ extended: true, limit:"25kb", parameterLimit:100 }));
app.use(express.json({limit:"25kb"}));
app.use(methodOverride("_method"));
app.use((req,res,next)=>{
  if(["GET","HEAD","OPTIONS"].includes(req.method))return next();
  const origin=req.get("origin");
  if(origin){
    try{if(new URL(origin).origin!==`${req.protocol}://${req.get("host")}`)return res.status(403).json({error:"Cross-site request blocked."});}
    catch{return res.status(403).json({error:"Invalid request origin."});}
  }
  next();
});

const sessionOptions={
    name:"purelyproducts.sid",
    secret:sessionSecret,
    store:MongoStore.create({
      mongoUrl:process.env.ATLAS_URL,
      collectionName:"sessions",
      ttl:14*24*60*60,
      touchAfter:24*60*60,
      autoRemove:"native"
    }),
    resave:false,
    saveUninitialized:false,
    rolling:true,
    cookie:{
        maxAge:14*24*60*60*1000,
        httpOnly:true,
        sameSite:"lax",
        secure:"auto"
    }
}

app.use(session(sessionOptions));
app.use(flash());

// ⭐ ROOT PUBLIC FOLDER
app.use(express.static(path.join(__dirname, "public")));
app.use("/app", express.static(path.join(__dirname, "public", "app")));

// Static files
// app.use(express.static(path.join(__dirname, "user/public")));
// app.use(express.static(path.join(__dirname, "admin/public")));

//use passport
app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

app.use((req,res,next)=>{
    res.locals.success=req.flash("success");
    res.locals.error=req.flash("error");
    res.locals.currUser=req.user;
    next();
});

// Routes
const userRoutes = require("./user/index");
const adminRoutes = require("./admin/admin");
const adminOrderRoutes = require("./admin/routes/orders.js");
const deliveryOrderRoutes = require("./delivery/routes/ordersAssign.js");
const deliveryRoutes=require("./delivery/delivery.js");
const products=require("./user/routes/porduct.js");
const shopAssistantRoutes=require("./user/routes/shopAssistant.js");
const recommendationRoutes=require("./user/routes/recommendations.js");

// Small read-only API used by the React storefront.
app.get("/api/products", async (req, res, next) => {
  try {
    const products = await Product.find({}).select("name nameHi price image rating description descriptionHi category categoryHi stock").lean();
    res.json({ products });
  } catch (error) {
    next(error);
  }
});
app.get("/api/notices", (req, res) => {
  res.json({ success: req.flash("success"), error: req.flash("error") });
});
app.use("/api/chat",shopAssistantRoutes);
app.use("/api/recommendations",recommendationRoutes);

const reactEntry = path.join(__dirname, "public", "app", "index.html");
const serveReact = (req, res, next) => {
  if ((req.get("accept") || "").toLowerCase().includes("application/json")) return next();
  res.sendFile(reactEntry, error => { if (error) next(); });
};
app.get("/product", serveReact);
app.get("/users/login", serveReact);
app.get("/users/signup", serveReact);
app.get("/", serveReact);

// Register admin order URLs at the app level so they cannot be swallowed by
// the broader /admin/users or /users route mounts.
app.use("/admin/users/orders",adminOrderRoutes);
app.use("/delivery/orders",deliveryOrderRoutes);
app.use("/", userRoutes);
app.use("/product",products);
app.use("/delivery",deliveryRoutes);
app.use("/admin", adminRoutes);

//middleware
app.use((req,res,next)=>{
  next(new ExpressError(404,"Page not found"));
});

app.use((err,req,res,next)=>{
  if(res.headersSent)return next(err);
  const status=Number.isInteger(err.status)&&err.status>=400&&err.status<=599?err.status:500;
  const message=status>=500?"Something went wrong. Please try again.":err.message;
  if(status>=500)console.error("Request failed:",err.name,err.message);
  if((req.get("accept")||"").includes("application/json")||req.path.startsWith("/api/"))return res.status(status).json({error:message});
  res.status(status);
  renderPage(req,res,"routes/error.ejs",{message,status});
});

// Render and local deployments can supply PORT; keep 8080 as the local default.
const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
    console.log(`Server started on port ${PORT}`);
});

mongoose.connect(process.env.ATLAS_URL)
  .then(() => console.log("Database connected"))
  .catch(error => {
    console.error("MongoDB connection failed. Check ATLAS_URL, DNS/network access, and Atlas database-user credentials.");
    console.error(`${error.name}: ${error.message}`);
  });
