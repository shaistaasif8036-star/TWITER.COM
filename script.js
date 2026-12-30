// ========================================
// X SOCIAL MEDIA CLONE - IMPROVED VERSION
// ========================================

// SAFE DATA LOADING
function loadData(key, fallback) {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return value ?? fallback;
    } catch {
        return fallback;
    }
}

let users = loadData("users", {});
let posts = loadData("posts", []);

if (!users || typeof users !== "object" || Array.isArray(users)) {
    users = {};
}

if (!Array.isArray(posts)) {
    posts = [];
}

let currentUser = localStorage.getItem("currentUser");

if (!users[currentUser]) {
    currentUser = null;
    localStorage.removeItem("currentUser");
}

// SAVE DATA
function saveData() {
    localStorage.setItem("users", JSON.stringify(users));
    localStorage.setItem("posts", JSON.stringify(posts));
}

// ========================================
// PASSWORD HASHING
// ========================================

async function hashPassword(password, salt = null) {

    if (!crypto.subtle) {
        throw new Error("Secure HTTPS connection required.");
    }

    const saltBytes = salt
        ? Uint8Array.from(atob(salt), c => c.charCodeAt(0))
        : crypto.getRandomValues(new Uint8Array(16));

    const key = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(password),
        "PBKDF2",
        false,
        ["deriveBits"]
    );

    const result = await crypto.subtle.deriveBits(
        {
            name: "PBKDF2",
            salt: saltBytes,
            iterations: 310000,
            hash: "SHA-256"
        },
        key,
        256
    );

    const hash = btoa(
        String.fromCharCode(...new Uint8Array(result))
    );

    return {
        salt: btoa(String.fromCharCode(...saltBytes)),
        hash
    };
}

// ========================================
// SIGNUP SYSTEM
// ========================================

async function signup() {

    const username = document
        .getElementById("username").value.trim().toLowerCase();

    const password = document.getElementById("password").value;

    if (!/^[a-z0-9_]{3,20}$/.test(username)) {
        alert("Username must be 3-20 characters (letters, numbers, underscore).");
        return;
    }

    if (password.length < 8) {
        alert("Password must be at least 8 characters!");
        return;
    }

    if (users[username]) {
        alert("Username already exists!");
        return;
    }

    try {
        const credentials = await hashPassword(password);

        users[username] = {
            passwordHash: credentials.hash,
            salt: credentials.salt,
            following: []
        };

        saveData();

        alert("Account created successfully! Please login.");

    } catch (error) {
        alert("Could not create account. Use HTTPS or localhost.");
    }
}

// ========================================
// LOGIN SYSTEM
// ========================================

async function login() {

    const username = document
        .getElementById("username").value.trim().toLowerCase();

    const password = document.getElementById("password").value;

    const user = users[username];

    if (!user || typeof password !== "string") {
        alert("Wrong username or password!");
        return;
    }

    try {

        let valid = false;

        // NEW HASHED PASSWORD
        if (user.passwordHash && user.salt) {

            const result = await hashPassword(password, user.salt);

            valid = result.hash === user.passwordHash;

        }

        // OLD PASSWORD MIGRATION
        else if (user.password === password) {

            const result = await hashPassword(password);

            delete user.password;

            user.passwordHash = result.hash;
            user.salt = result.salt;

            if (!Array.isArray(user.following)) {
                user.following = [];
            }

            saveData();

            valid = true;
        }

        if (!valid) {
            alert("Wrong username or password!");
            return;
        }

        currentUser = username;

        localStorage.setItem("currentUser", username);

        showPage("homePage");

        renderPosts();

        alert("Login successful!");

    } catch (error) {
        alert("Login failed. Please try again.");
    }
}

// ========================================
// PAGE NAVIGATION
// ========================================

function showPage(page) {

    ["loginPage", "homePage", "profilePage"].forEach(id => {
        document.getElementById(id)?.classList.add("hidden");
    });

    document.getElementById(page)?.classList.remove("hidden");
}

// ========================================
// LOGOUT
// ========================================

function logout() {

    currentUser = null;

    localStorage.removeItem("currentUser");

    showPage("loginPage");
}

// ========================================
// CREATE POST
// ========================================

function sendPost() {

    if (!currentUser || !users[currentUser]) {
        alert("Please login first!");
        return;
    }

    const input = document.getElementById("postInput");

    const text = input.value.trim();

    if (!text) {
        alert("Write something before posting!");
        return;
    }

    if (text.length > 280) {
        alert("Post cannot exceed 280 characters!");
        return;
    }

    const newPost = {
        id: crypto.randomUUID(),
        user: currentUser,
        text: text,
        likes: [],
        date: new Date().toLocaleString()
    };

    posts.unshift(newPost);

    saveData();

    input.value = "";

    renderPosts();
}

// ========================================
// DISPLAY POSTS
// ========================================

function renderPosts() {

    const box = document.getElementById("posts");

    if (!box) return;

    box.innerHTML = "";

    if (!currentUser || !users[currentUser]) return;

    posts.forEach(post => {

        if (!post || typeof post.text !== "string") return;

        if (!Array.isArray(post.likes)) {
            post.likes = [];
        }

        const div = document.createElement("div");
        div.className = "post";

        const name = document.createElement("div");
        name.className = "username";
        name.textContent = "@" + post.user;

        const date = document.createElement("small");
        date.style.color = "#71767b";
        date.textContent = post.date || "";

        const content = document.createElement("div");
        content.className = "post-text";
        content.textContent = post.text;

        const actions = document.createElement("div");
        actions.className = "actions";

        // LIKE BUTTON
        const like = document.createElement("button");

        const liked = post.likes.includes(currentUser);

        like.textContent =
            (liked ? "❤️ " : "🤍 ") + post.likes.length;

        like.onclick = () => toggleLike(post.id);

        actions.appendChild(like);

        // FOLLOW BUTTON
        if (post.user !== currentUser && users[post.user]) {

            const follow = document.createElement("button");

            const following =
                users[currentUser].following.includes(post.user);

            follow.textContent =
                following ? "Following" : "+ Follow";

            follow.onclick = () => toggleFollow(post.user);

            actions.appendChild(follow);
        }

        div.appendChild(name);
        div.appendChild(date);
        div.appendChild(content);
        div.appendChild(actions);

        box.appendChild(div);
    });
}

// ========================================
// LIKE SYSTEM
// ========================================

function toggleLike(id) {

    if (!currentUser || !users[currentUser]) return;

    const post = posts.find(p => p.id === id);

    if (!post || !Array.isArray(post.likes)) return;

    if (post.likes.includes(currentUser)) {

        post.likes = post.likes.filter(
            user => user !== currentUser
        );

    } else {

        post.likes.push(currentUser);
    }

    saveData();

    renderPosts();
}

// ========================================
// FOLLOW SYSTEM
// ========================================

function toggleFollow(username) {

    if (!currentUser || !users[currentUser]) return;

    if (!users[username] || username === currentUser) return;

    const following = users[currentUser].following;

    if (!Array.isArray(following)) return;

    if (following.includes(username)) {

        users[currentUser].following =
            following.filter(user => user !== username);

    } else {

        following.push(username);
    }

    saveData();

    renderPosts();
}

// ========================================
// PROFILE SYSTEM
// ========================================

function showProfile() {

    if (!currentUser || !users[currentUser]) return;

    showPage("profilePage");

    const myPosts = posts.filter(
        post => post.user === currentUser
    ).length;

    const following = users[currentUser].following.length;

    document.getElementById("profileInfo").textContent =
        "Username: @" + currentUser +
        " | Posts: " + myPosts +
        " | Following: " + following;
}

// ========================================
// HOME PAGE
// ========================================

function showHome() {

    if (!currentUser || !users[currentUser]) return;

    showPage("homePage");

    renderPosts();
}

// ========================================
// AUTO LOGIN
// ========================================

if (currentUser && users[currentUser]) {

    showPage("homePage");

    renderPosts();

} else {

    currentUser = null;

    localStorage.removeItem("currentUser");

    showPage("loginPage");
}