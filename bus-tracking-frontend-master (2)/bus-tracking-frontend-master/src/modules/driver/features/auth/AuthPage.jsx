import React, { useState } from 'react';
import DriverLogin from './Login';
import DriverSignUp from './SignUp';

const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true);

  return (
    <>
      {isLogin ? (
        <DriverLogin onSwitchToSignup={() => setIsLogin(false)} />
      ) : (
        <DriverSignUp onSwitchToLogin={() => setIsLogin(true)} />
      )}
    </>
  );
};

export default AuthPage;
