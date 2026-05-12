export default function SignInPage() {
  return (
    <main className="sign-in-shell">
      <section className="page-header panel">
        <span className="eyebrow">Customer access</span>
        <h1>Sign in</h1>
        <p>
          This page is the entry point for customer sessions. The next step will be wiring this into
          your real auth provider and entitlement checks.
        </p>
      </section>

      <section className="form-card">
        <h1>Account access</h1>
        <form className="form-grid">
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" name="email" placeholder="client@example.com" type="email" />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" name="password" placeholder="Password" type="password" />
          </div>
          <button className="button primary" type="submit">
            Sign in
          </button>
        </form>
        <p className="note">
          Recommended production path: add passkeys or TOTP and validate an active paid plan before
          issuing VPN config material.
        </p>
      </section>
    </main>
  );
}
