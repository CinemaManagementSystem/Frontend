import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { RegisterForm } from '@/components/forms/RegisterForm/RegisterForm';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';

export const RegisterPage: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <LanguageSwitcher />
      </div>
      <div className="text-center space-y-1">
        <h2 className="text-2xl font-black text-foreground uppercase tracking-tight">
          {t('register', 'Create an account')}
        </h2>
        <p className="text-xs text-muted-foreground">
          {t('home.getCloserFilms', 'Join Cinematique for the best movie experience')}
        </p>
      </div>
      <RegisterForm />
      <p className="text-center text-xs text-muted-foreground">
        {t('auth.haveAccount', 'Already have an account?')}{' '}
        <Link to="/login" className="text-[#E50914] font-bold hover:underline">
          {t('login', 'Sign In')}
        </Link>
      </p>
    </div>
  );
};
