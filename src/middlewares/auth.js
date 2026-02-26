const authMiddleware = (req, res, next) => {
    // Si no existe el usuario en la sesión, lo mandamos al login
    if (!req.session || !req.session.user) {
        return res.redirect('/login');
    }
    // Si está logueado, lo dejamos pasar
    next();
};

module.exports = authMiddleware;