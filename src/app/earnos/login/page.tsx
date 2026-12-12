import { GoogleButton } from "@/components/GoogleButton";
import { googleClientId } from "@/lib/google";
import { PasswordForm } from "./PasswordForm";
import { Icon, type IconName } from "@/components/Icon";

const WHO: [IconName, string, string][] = [
  ["lock", "Owner", "The owner's address opens the private workspace: Brain, leads, calls, money."],
  ["user", "Everyone else", "Signing in keeps you on the public site: tenders, posts and the blog."],
  ["globe", "No account needed", "Browsing and saving tenders work without signing in."],
];

export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = (await searchParams).next;
  const id = googleClientId(), password = !!process.env.EARNOS_ADMIN_PASSWORD;
  return (<div className="card signin">
    <span className="signin-badge" aria-hidden="true"><Icon name="user" size={30} /></span>
    <h1>Sign in</h1>
    {id && <GoogleButton clientId={id} next={next} />}
    {password && <PasswordForm />}
    {!id && !password && <p className="meta">Sign-in is not set up yet.</p>}
    <ul>{WHO.map(([icon, title, text]) => <li key={title}><span><Icon name={icon} size={20} /></span><div><strong>{title}</strong><p>{text}</p></div></li>)}</ul>
  </div>);
}
