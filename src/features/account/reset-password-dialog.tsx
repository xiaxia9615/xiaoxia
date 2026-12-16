import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { AUTH_FEATURES, resetPassword, sendResetCode } from "@/lib/api";

const schema = z
  .object({
    email: z.string().email("请输入正确的邮箱地址"),
    code: z.string().length(6, "请输入 6 位验证码"),
    newPassword: z.string().min(6, "密码至少 6 位").max(32, "密码最多 32 位"),
    confirm: z.string().min(1, "请再次输入密码"),
  })
  .refine((v) => v.newPassword === v.confirm, {
    message: "两次输入的密码不一致",
    path: ["confirm"],
  });

type ResetForm = z.infer<typeof schema>;

const EMPTY_FORM: ResetForm = { email: "", code: "", newPassword: "", confirm: "" };

/**
 * 重置密码弹窗：邮箱 + 验证码 + 新密码。
 * 流程：填邮箱 → 发码 → 输码 + 新密码 → 提交。
 */
export function ResetPasswordDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [countdown, setCountdown] = useState(0);
  const [sending, setSending] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<ResetForm>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY_FORM,
  });

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  if (!AUTH_FEATURES.resetPassword) return null;

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      form.reset(EMPTY_FORM);
      setCountdown(0);
    }
    onOpenChange(nextOpen);
  };

  const handleSendCode = async () => {
    const email = form.getValues("email");
    const ok = await form.trigger("email");
    if (!ok) return;

    setSending(true);
    try {
      await sendResetCode(email);
      toast.success("验证码已发送", { description: "请查收邮箱（10 分钟内有效）" });
      setCountdown(60);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "发送失败，请稍后重试");
    } finally {
      setSending(false);
    }
  };

  const onSubmit = form.handleSubmit(async (values) => {
    setSubmitting(true);
    try {
      await resetPassword(values.email, values.code, values.newPassword);
      toast.success("密码已重置", { description: "请使用新密码登录" });
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "重置失败，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>重置密码</DialogTitle>
          <DialogDescription>
            输入注册邮箱，我们会发送 6 位验证码。
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={onSubmit} className="space-y-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>邮箱</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="you@example.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="code"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>验证码</FormLabel>
                  <div className="flex gap-2">
                    <FormControl>
                      <Input placeholder="6 位数字" maxLength={6} {...field} />
                    </FormControl>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => void handleSendCode()}
                      disabled={sending || countdown > 0}
                      className="shrink-0"
                    >
                      {sending ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : countdown > 0 ? (
                        `${countdown}s`
                      ) : (
                        "发送验证码"
                      )}
                    </Button>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="newPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>新密码</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="至少 6 位" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="confirm"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>确认密码</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="再次输入新密码" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={submitting}
              >
                取消
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="size-4 animate-spin" />}
                重置密码
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
