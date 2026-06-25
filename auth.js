// ----------------------
// Get Elements
// ----------------------

const loginSection = document.getElementById("loginSection");
const registerSection = document.getElementById("registerSection");

const showRegister = document.getElementById("showRegister");
const showLogin = document.getElementById("showLogin");

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

// ----------------------
// User Storage
// ----------------------

let users = JSON.parse(localStorage.getItem("users")) || [];

// ----------------------
// Already Logged In
// ----------------------

if(localStorage.getItem("currentUser")){
    window.location.href = "index.html";
}

// ----------------------
// Switch Forms
// ----------------------

showRegister.addEventListener("click", function(e){

    e.preventDefault();

    loginSection.style.display = "none";
    registerSection.style.display = "block";

});

showLogin.addEventListener("click", function(e){

    e.preventDefault();

    registerSection.style.display = "none";
    loginSection.style.display = "block";

});

// ----------------------
// Register
// ----------------------

registerForm.addEventListener("submit", function(e){

    e.preventDefault();

    const username =
        document.getElementById("registerUsername").value.trim();

    const email =
        document.getElementById("registerEmail").value.trim();

    const password =
        document.getElementById("registerPassword").value;

    const confirm =
        document.getElementById("confirmPassword").value;

    if(password !== confirm){

        alert("Passwords do not match");

        return;

    }

    const exists = users.find(user =>
        user.username === username
    );

    if(exists){

        alert("Username already exists");

        return;

    }

    users.push({

        username: username,

        email: email,

        password: password,

        tasks: []

    });

    localStorage.setItem(

        "users",

        JSON.stringify(users)

    );

    alert("Account Created Successfully!");

    registerForm.reset();

    registerSection.style.display = "none";
    loginSection.style.display = "block";

});

// ----------------------
// Login
// ----------------------

loginForm.addEventListener("submit", function(e){

    e.preventDefault();

    const username =
        document.getElementById("loginUsername").value.trim();

    const password =
        document.getElementById("loginPassword").value;

    const user = users.find(user =>

        user.username === username &&
        user.password === password

    );

    if(!user){

        alert("Invalid Username or Password");

        return;

    }

    localStorage.setItem(

        "currentUser",

        JSON.stringify(user)

    );

    window.location.href = "index.html";

});