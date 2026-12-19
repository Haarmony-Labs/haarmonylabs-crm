import type { Metadata } from "next";
import { changePassword } from "@/app/actions";
import { Form } from "@/components/Form";
import { PasswordField } from "@/components/PasswordField";
import { Title } from "@/components/ui";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Change password" };

export default async function AccountPage() {
  const me = await requireUser();
  return (
    <div className="max-w-xl">
      <Title sub={`This changes the password for ${me} only. Your other devices are logged out.`}>Change password</Title>
      <Form action={changePassword} submit="Change password" clear className="panel space-y-5 p-5 md:p-7">
        <PasswordField name="current" label="Current password" />
        <PasswordField name="next" label="New password" fresh hint="10 or more characters. Three or four random words are easy to remember." />
        <PasswordField name="again" label="New password again" fresh />
      </Form>
    </div>
  );
}
