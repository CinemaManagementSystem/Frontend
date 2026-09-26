import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LoginForm } from '@/components/forms/LoginForm/LoginForm';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';

export const LoginPage: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <LanguageSwitcher />
      </div>
      <div className="text-center space-y-1">
        <h2 className="text-2xl font-black text-foreground uppercase tracking-tight">
          {t('auth.welcomeBack', 'Welcome back to Cinematique')}
        </h2>
        <p className="text-xs text-muted-foreground">
          {t('auth.enterCredentials', 'Enter your credentials to access your account')}
        </p>
      </div>
      <LoginForm />
      <p className="text-center text-xs text-muted-foreground">
        {t('auth.noAccount', "Don't have an account?")}{' '}
        <Link to="/register" className="text-[#E50914] font-bold hover:underline">
          {t('register', 'Sign Up')}
        </Link>
      </p>
    </div>
  );
};

