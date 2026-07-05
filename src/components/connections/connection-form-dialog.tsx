import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAddAccount, useTestAccount, useUpdateAccount } from "@/hooks/use-accounts";
import type { Account } from "@/types/account";

const schema = z.object({
  name: z.string().min(1, "请输入连接名称"),
  url: z.string().url("请输入合法的 WebDAV 地址"),
  username: z.string().min(1, "请输入用户名"),
  password: z.string(),
  allowInsecureTls: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

function defaultValuesFor(account?: Account | null): FormValues {
  return {
    name: account?.name ?? "",
    url: account?.url ?? "",
    username: account?.username ?? "",
    password: "",
    allowInsecureTls: account?.allowInsecureTls ?? false,
  };
}

interface ConnectionFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account?: Account | null;
}

export function ConnectionFormDialog({ open, onOpenChange, account }: ConnectionFormDialogProps) {
  const isEdit = Boolean(account);
  const addAccount = useAddAccount();
  const updateAccount = useUpdateAccount();
  const testAccount = useTestAccount();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: defaultValuesFor(account),
  });

  useEffect(() => {
    if (open) form.reset(defaultValuesFor(account));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account, open]);

  async function handleTest() {
    const values = form.getValues();
    try {
      await testAccount.mutateAsync({ ...values, password: values.password || undefined });
      toast.success("连接成功");
    } catch (err) {
      toast.error(`连接失败: ${err}`);
    }
  }

  async function onSubmit(values: FormValues) {
    try {
      const input = { ...values, password: values.password || undefined };
      if (isEdit && account) {
        await updateAccount.mutateAsync({ id: account.id, input });
        toast.success("连接已更新");
      } else {
        await addAccount.mutateAsync(input);
        toast.success("连接已添加");
      }
      onOpenChange(false);
    } catch (err) {
      toast.error(`保存失败: ${err}`);
    }
  }

  const saving = addAccount.isPending || updateAccount.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "编辑连接" : "新建连接"}</DialogTitle>
          <DialogDescription>填写 WebDAV 服务器信息，密码会安全存储在系统密钥链中。</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <div className="space-y-2">
            <Label htmlFor="name">名称</Label>
            <Input id="name" {...form.register("name")} placeholder="我的坚果云" />
            {form.formState.errors.name && (
              <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="url">服务器地址</Label>
            <Input id="url" {...form.register("url")} placeholder="https://dav.example.com/dav" />
            {form.formState.errors.url && (
              <p className="text-sm text-destructive">{form.formState.errors.url.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="username">用户名</Label>
            <Input id="username" {...form.register("username")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">密码{isEdit ? "（留空则不修改）" : ""}</Label>
            <Input id="password" type="password" {...form.register("password")} />
          </div>
          <div className="flex items-center gap-2">
            <Controller
              control={form.control}
              name="allowInsecureTls"
              render={({ field }) => (
                <Checkbox
                  id="allowInsecureTls"
                  checked={field.value}
                  onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                />
              )}
            />
            <Label htmlFor="allowInsecureTls" className="font-normal text-muted-foreground">
              忽略 TLS 证书错误（仅用于自签名测试环境）
            </Label>
          </div>
          <DialogFooter className="gap-2 sm:justify-between">
            <Button type="button" variant="outline" onClick={handleTest} disabled={testAccount.isPending}>
              {testAccount.isPending ? "测试中…" : "测试连接"}
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "保存中…" : "保存"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
