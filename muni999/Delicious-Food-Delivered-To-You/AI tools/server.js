const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const PORT = 5000;
const SECRET = process.env.JWT_SECRET || "change-this-secret-before-deployment";

// DATABASE CONNECTION
mongoose.connect(
    process.env.MONGO_URI || "mongodb://127.0.0.1:27017/foodiehub"
).then(() => console.log("MongoDB Connected"))
 .catch(err => console.log(err.message));

// DATABASE MODELS
const User = mongoose.model("User", new mongoose.Schema({
    name: String,
    email: { type: String, unique: true },
    password: String,
    role: { type: String, default: "customer" }
}));

const Restaurant = mongoose.model("Restaurant", new mongoose.Schema({
    name: String,
    cuisine: String,
    image: String,
    rating: Number
}));

const Product = mongoose.model("Product", new mongoose.Schema({
    name: String,
    description: String,
    price: Number,
    category: String,
    image: String,
    restaurant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Restaurant"
    }
}));

const Order = mongoose.model("Order", new mongoose.Schema({
    user: mongoose.Schema.Types.ObjectId,
    items: Array,
    address: String,
    total: Number,
    status: { type: String, default: "Pending" }
}, { timestamps: true }));

// AUTHENTICATION
function auth(req, res, next) {
    try {
        const token = req.headers.authorization?.split(" ")[1];

        if (!token) {
            return res.status(401).json({ message: "Login required" });
        }

        req.user = jwt.verify(token, SECRET);
        next();
    } catch {
        res.status(401).json({ message: "Invalid token" });
    }
}

// ADMIN CHECK
function admin(req, res, next) {
    if (req.user.role !== "admin") {
        return res.status(403).json({ message: "Admin only" });
    }
    next();
}

// COMPLETE FRONTEND
app.get("/", (req, res) => {
    res.send(`<!DOCTYPE html>
<html>
<head>
<title>Foodie Hub</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
*{box-sizing:border-box;margin:0;padding:0;font-family:Arial}
body{background:#fff8f1;color:#333}
header{background:#222;color:white;padding:18px 6%;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:15px}
.logo{color:orange;font-size:26px}
nav a{color:white;text-decoration:none;margin:10px}
nav a:hover{color:orange}
.hero{height:350px;background:linear-gradient(#0008,#0008),url('https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200') center/cover;display:grid;place-items:center;text-align:center;color:white;padding:20px}
.hero h1{font-size:40px;margin-bottom:15px}
button{background:orange;color:white;border:0;padding:11px 18px;border-radius:5px;cursor:pointer;margin:5px}
button:hover{background:#d76d00}
section{padding:40px 6%;text-align:center}
h2{margin-bottom:25px}
input,textarea{padding:12px;margin:8px;border:1px solid #ccc;border-radius:5px;max-width:100%}
input{width:300px}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:22px}
.card{background:white;padding-bottom:18px;border-radius:10px;overflow:hidden;box-shadow:0 2px 10px #0002}
.card img{width:100%;height:180px;object-fit:cover}
.card h3,.card p{margin:12px}
.price{color:#e87500;font-size:20px}
#cart{background:white}
#cartItems{max-width:600px;margin:auto}
footer{background:#222;color:white;text-align:center;padding:25px}
@media(max-width:700px){.grid{grid-template-columns:1fr 1fr}.hero h1{font-size:28px}header{justify-content:center}nav{text-align:center}}
@media(max-width:450px){.grid{grid-template-columns:1fr}}
</style>
</head>
<body>

<header>
<h2 class="logo">🍔 Foodie Hub</h2>
<nav>
<a href="/">Home</a>
<a href="#restaurants">Restaurants</a>
<a href="#menu">Menu</a>
<a href="#cart">Cart 🛒 <span id="count">0</span></a>
<a href="#account">Account</a>
</nav>
</header>

<div class="hero">
<div>
<h1>Delicious Food Delivered To You</h1>
<p>Order your favourite food from the best restaurants!</p>
<button onclick="document.getElementById('menu').scrollIntoView()">Order Now</button>
</div>
</div>

<section id="restaurants">
<h2>Popular Restaurants</h2>
<div class="grid" id="restaurantsList"></div>
</section>

<section id="menu">
<h2>Explore Our Food Menu</h2>
<input id="search" placeholder="Search food..." oninput="loadProducts()">
<div>
<button onclick="category='';loadProducts()">All</button>
<button onclick="category='Pizza';loadProducts()">Pizza</button>
<button onclick="category='Burger';loadProducts()">Burger</button>
<button onclick="category='Biryani';loadProducts()">Biryani</button>
<button onclick="category='Dessert';loadProducts()">Dessert</button>
</div>
<div class="grid" id="products"></div>
</section>

<section id="account">
<h2>Customer Account</h2>
<input id="name" placeholder="Your name">
<br>
<input id="email" type="email" placeholder="Email">
<br>
<input id="password" type="password" placeholder="Password">
<br>
<button onclick="register()">Register</button>
<button onclick="login()">Login</button>
<button onclick="logout()">Logout</button>
<p id="message"></p>
</section>

<section id="cart">
<h2>Shopping Cart 🛒</h2>
<div id="cartItems">Your cart is empty.</div>
<h3>Total: ₹<span id="total">0</span></h3>
<br>
<textarea id="address" placeholder="Enter delivery address"></textarea>
<br>
<button onclick="checkout()">Place Order</button>
</section>

<footer>
<h2>Foodie Hub</h2>
<p>Fresh Food | Best Restaurants | Fast Delivery</p>
<p>© 2026 Foodie Hub</p>
</footer>

<script>
let products=[];
let restaurants=[];
let cart=JSON.parse(localStorage.getItem("cart")||"[]");
let token=localStorage.getItem("token")||"";
let category="";

async function api(url,options={}){
    const response=await fetch(url,{
        ...options,
        headers:{
            "Content-Type":"application/json",
            ...(token?{Authorization:"Bearer "+token}:{}),
            ...(options.headers||{})
        }
    });
    const data=await response.json();
    if(!response.ok)throw Error(data.message||"Request failed");
    return data;
}

function saveCart(){
    localStorage.setItem("cart",JSON.stringify(cart));
    renderCart();
}

async function loadRestaurants(){
    try{
        restaurants=await api("/api/restaurants");
        document.getElementById("restaurantsList").innerHTML=
        restaurants.map(r=>`
        <div class="card">
        <img src="${r.image||''}" alt="${r.name}">
        <h3>${r.name}</h3>
        <p>${r.cuisine||"Restaurant"} ⭐ ${r.rating||4.5}</p>
        </div>`).join("");
    }catch(e){console.log(e.message)}
}

async function loadProducts(){
    try{
        const params=new URLSearchParams();
        if(category)params.set("category",category);
        params.set("search",document.getElementById("search").value);

        products=await api("/api/products?"+params.toString());

        document.getElementById("products").innerHTML=
        products.map(p=>`
        <div class="card">
        <img src="${p.image||''}" alt="${p.name}">
        <h3>${p.name}</h3>
        <p>${p.description||""}</p>
        <p class="price">₹${p.price}</p>
        <button onclick="addCart('${p._id}')">Add to Cart</button>
        </div>`).join("")||"No products found";
    }catch(e){console.log(e.message)}
}

function addCart(id){
    const p=products.find(x=>x._id===id);
    if(!p)return;
    const item=cart.find(x=>x.productId===id);
    if(item)item.quantity++;
    else cart.push({productId:id,name:p.name,price:p.price,quantity:1});
    saveCart();
}

function renderCart(){
    let total=0,count=0;
    const container=document.getElementById("cartItems");
    container.innerHTML="";

    cart.forEach((item,index)=>{
        total+=item.price*item.quantity;
        count+=item.quantity;

        const div=document.createElement("div");
        div.style.padding="12px";
        div.textContent=item.name+" - ₹"+item.price+" x "+item.quantity+" ";

        const minus=document.createElement("button");
        minus.textContent="-";
        minus.onclick=()=>changeQty(index,-1);

        const plus=document.createElement("button");
        plus.textContent="+";
        plus.onclick=()=>changeQty(index,1);

        const remove=document.createElement("button");
        remove.textContent="Remove";
        remove.onclick=()=>{
            cart.splice(index,1);
            saveCart();
        };

        div.append(minus,plus,remove);
        container.appendChild(div);
    });

    if(!cart.length)container.textContent="Your cart is empty.";
    document.getElementById("total").textContent=total;
    document.getElementById("count").textContent=count;
}

function changeQty(index,change){
    cart[index].quantity+=change;
    if(cart[index].quantity<=0)cart.splice(index,1);
    saveCart();
}

async function register(){
    try{
        const data=await api("/api/register",{
            method:"POST",
            body:JSON.stringify({
                name:document.getElementById("name").value,
                email:document.getElementById("email").value,
                password:document.getElementById("password").value
            })
        });
        document.getElementById("message").textContent=data.message;
    }catch(e){
        document.getElementById("message").textContent=e.message;
    }
}

async function login(){
    try{
        const data=await api("/api/login",{
            method:"POST",
            body:JSON.stringify({
                email:document.getElementById("email").value,
                password:document.getElementById("password").value
            })
        });
        token=data.token;
        localStorage.setItem("token",token);
        document.getElementById("message").textContent="Login successful!";
    }catch(e){
        document.getElementById("message").textContent=e.message;
    }
}

function logout(){
    token="";
    localStorage.removeItem("token");
    document.getElementById("message").textContent="Logged out.";
}

async function checkout(){
    if(!token){
        alert("Please login first!");
        return;
    }
    const address=document.getElementById("address").value.trim();
    if(!cart.length||!address){
        alert("Add food and delivery address.");
        return;
    }
    try{
        const data=await api("/api/orders",{
            method:"POST",
            body:JSON.stringify({
                address,
                items:cart.map(i=>({
                    productId:i.productId,
                    quantity:i.quantity
                }))
            })
        });
        alert("Order successful! ID: "+data.order._id);
        cart=[];
        saveCart();
    }catch(e){alert(e.message)}
}

loadRestaurants();
loadProducts();
renderCart();
</script>
</body>
</html>`);
});

// AUTH API
app.post("/api/register", async (req,res)=>{
    try{
        const {name,email,password}=req.body;
        if(!name||!email||!password||password.length<8)
            return res.status(400).json({message:"Enter valid details; password must have 8 characters."});

        const exists=await User.findOne({email:email.toLowerCase()});
        if(exists)return res.status(409).json({message:"Email already registered"});

        const hash=await bcrypt.hash(password,12);
        await User.create({name,email:email.toLowerCase(),password:hash});
        res.status(201).json({message:"Registration successful"});
    }catch(e){res.status(500).json({message:"Registration failed"})}
});

app.post("/api/login",async(req,res)=>{
    try{
        const user=await User.findOne({email:req.body.email?.toLowerCase()});
        if(!user||!await bcrypt.compare(req.body.password||"",user.password))
            return res.status(401).json({message:"Invalid login details"});

        const token=jwt.sign(
            {id:user._id,role:user.role},
            SECRET,
            {expiresIn:"1d"}
        );
        res.json({token,message:"Login successful"});
    }catch(e){res.status(500).json({message:"Login failed"})}
});

// RESTAURANT API
app.get("/api/restaurants",async(req,res)=>{
    try{
        res.json(await Restaurant.find());
    }catch(e){res.status(500).json({message:"Error loading restaurants"})}
});

// PRODUCT API
app.get("/api/products",async(req,res)=>{
    try{
        const filter={};
        if(req.query.category)filter.category=req.query.category;
        if(req.query.search)filter.name={$regex:req.query.search,$options:"i"};

        res.json(await Product.find(filter).populate("restaurant","name"));
    }catch(e){res.status(500).json({message:"Error loading products"})}
});

// ADMIN PRODUCT API
app.post("/api/products",auth,admin,async(req,res)=>{
    try{
        const p=await Product.create(req.body);
        res.status(201).json(p);
    }catch(e){res.status(400).json({message:e.message})}
});

// ORDER API
app.post("/api/orders",auth,async(req,res)=>{
    try{
        const {items,address}=req.body;
        if(!Array.isArray(items)||!items.length||items.length>50||!address?.trim())
            return res.status(400).json({message:"Invalid order"});

        let total=0;
        const verifiedItems=[];

        for(const item of items){
            const p=await Product.findById(item.productId);
            const quantity=Number(item.quantity);
            if(!p||!Number.isInteger(quantity)||quantity<1||quantity>50)
                return res.status(400).json({message:"Invalid product or quantity"});

            total+=p.price*quantity;
            verifiedItems.push({
                product:p._id,
                name:p.name,
                price:p.price,
                quantity
            });
        }

        const order=await Order.create({
            user:req.user.id,
            items:verifiedItems,
            address:address.trim(),
            total
        });

        res.status(201).json({message:"Order placed",order});
    }catch(e){res.status(500).json({message:"Order failed"})}
});

// START SERVER
app.listen(PORT,()=>{
    console.log("Foodie Hub running at http://localhost:"+PORT);
});