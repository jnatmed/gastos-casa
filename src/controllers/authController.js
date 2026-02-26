const supabase = require('../config/supabase');

const authController = {
    // Muestra la página de login
    showLogin: (req, res) => {
        res.render('login', { title: 'Iniciar Sesión' });
    },

    // Procesa el inicio de sesión
    login: async (req, res) => {
        const { email, password } = req.body;
        
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (error) {
            console.log("ERROR DE SUPABASE:", error.message); 
            return res.render('login', { error: 'Credenciales inválidas' });
        }

        // Guardamos el usuario en la sesión de Express
        req.session.user = data.user;
        res.redirect('/');
    },

    // Cierra la sesión
    logout: async (req, res) => {
        await supabase.auth.signOut();
        req.session.destroy();
        res.redirect('/login');
    }
};

module.exports = authController;