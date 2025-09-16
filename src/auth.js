// src/auth.js
import { supabase } from './lib/supabaseClient.js';

const emailInput = document.getElementById('email-input');
const passwordInput = document.getElementById('password-input');
const loginBtn = document.getElementById('login-btn');
const registerBtn = document.getElementById('register-btn');
const errorMessage = document.getElementById('error-message');

// Si el usuario ya está logueado, lo redirige al panel principal.
supabase.auth.onAuthStateChange((event, session) => {
    if (session) {
        window.location.href = 'lista-avisos.html';
    }
});

// Función para mostrar errores en la UI
const showError = (message) => {
    errorMessage.textContent = message;
    errorMessage.classList.remove('hidden');
};

// Función para manejar el registro de nuevos usuarios
registerBtn.addEventListener('click', async () => {
    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();

    if (!email || !password) {
        showError("Por favor, completa todos los campos.");
        return;
    }

    const { data, error } = await supabase.auth.signUp({
        email: email,
        password: password,
    });

    if (error) {
        showError(error.message);
    } else {
        // La redirección se maneja con onAuthStateChange
        alert('¡Registro exitoso! Por favor, revisa tu correo para confirmar tu cuenta.');
    }
});

// Función para manejar el inicio de sesión
loginBtn.addEventListener('click', async () => {
    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();

    if (!email || !password) {
        showError("Por favor, completa todos los campos.");
        return;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
        email: email,
        password: password,
    });

    if (error) {
        showError(error.message);
    }
    // La redirección se maneja con onAuthStateChange
});