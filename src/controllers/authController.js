const supabase = require('../config/supabase');

const authController = {
    // Muestra la página de login
    showLogin: (req, res) => {
        res.render('login', { title: 'Iniciar Sesión' });
    },

    // Procesa el inicio de sesión
    login: async (req, res) => {
        const { email, password } = req.body;
        
        console.log(">>> Intento de login para:", email);

        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (error) {
            console.log(">>> ERROR DE SUPABASE:", error.message); 
            return res.render('login', { title: 'Iniciar Sesión', error: 'Credenciales inválidas' });
        }

        // DEBUG: Ver si el objeto user existe
        console.log(">>> Usuario autenticado correctamente:", data.user ? data.user.email : 'No user data');

        // Guardamos el usuario en la sesión de Express
        req.session.user = data.user;

        // IMPORTANTE: Forzamos el guardado de la sesión antes de redireccionar
        req.session.save((err) => {
            if (err) {
                console.error(">>> ERROR AL GUARDAR SESIÓN:", err);
                return res.render('login', { title: 'Iniciar Sesión', error: 'Error de sesión' });
            }
            console.log(">>> Sesión guardada, redireccionando...");
            res.redirect('/');
        });
    },

    // Cierra la sesión
    logout: async (req, res) => {
        await supabase.auth.signOut();
        req.session.destroy();
        res.redirect('/login');
    }
};

module.exports = authController;