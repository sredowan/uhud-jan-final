import React, { useState } from 'react';
import { authClient } from '../lib/auth-client';
import { Field, inputClass } from '../components/admin/ui';
import { usePageMeta } from '../lib/meta';

const Login: React.FC = () => {
    usePageMeta('Sign in | Uhud Builders', 'Sign in to manage the Uhud Builders website.');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const { error } = await authClient.signIn.email({
                email: email.trim(),
                password,
            });

            if (error) {
                setError(error.status === 401 ? 'That email and password do not match. Check both and try again.' : error.message || 'You could not be signed in. Try again.');
            } else {
                // A full page load, because the app may still remember that nobody was signed in.
                window.location.assign('/admin');
                return;
            }
        } catch (err) {
            setError('No connection to the website. Check your internet and try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-bottle px-4 py-10 font-sans">
            <main className="w-full max-w-md rounded-2xl bg-white p-8 sm:p-10">
                <img src="/logo.png" alt="Uhud Builders" className="h-14 w-auto" />
                <h1 className="display mt-7 text-4xl text-bottle">Sign in</h1>
                <p className="mt-1 text-muted">Manage your projects, photos and messages.</p>
                <form onSubmit={handleLogin} className="mt-7 space-y-5">
                    {error && <p role="alert" className="rounded-lg bg-[#fbeceb] px-4 pb-2.5 pt-3 leading-snug text-[#8c1d17]">{error}</p>}
                    <Field label="Email"><input type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} className={inputClass} /></Field>
                    <Field label="Password"><input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} className={inputClass} /></Field>
                    <button type="submit" disabled={loading} className="btn btn-primary w-full justify-center disabled:opacity-60">{loading ? 'Signing in' : 'Sign in'}</button>
                </form>
                <a href="/" className="mt-6 inline-block text-muted underline underline-offset-4 hover:text-ink">Back to the website</a>
            </main>
        </div>
    );
};

export default Login;
