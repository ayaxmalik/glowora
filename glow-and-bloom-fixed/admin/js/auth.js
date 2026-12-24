// Guard: redirect if no token
if (location.pathname.endsWith('login.html') === false) {
  if (!localStorage.getItem('gb_admin_token')) location.href = 'login.html';
}
function logout() {
  localStorage.removeItem('gb_admin_token');
  localStorage.removeItem('gb_admin_email');
  location.href = 'login.html';
}