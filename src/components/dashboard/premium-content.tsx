"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface PremiumContentProps {
  hasAccess: boolean;
}

export function PremiumContent({ hasAccess }: PremiumContentProps) {
  if (!hasAccess) {
    return (
      <Card className="border-dashed">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <svg
              className="h-8 w-8 text-primary"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
          </div>
          <CardTitle>Premium Content</CardTitle>
          <CardDescription>
            Subscribe to unlock exclusive member content
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center">
          <Button asChild>
            <Link href="/plans">Get Access</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <svg
            className="h-5 w-5 text-green-500"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          Premium Content Unlocked
        </CardTitle>
        <CardDescription>
          You have full access to all member content
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-lg bg-muted p-4">
          <h4 className="font-medium mb-2">Welcome to the Members Area</h4>
          <p className="text-sm text-muted-foreground">
            As a subscriber, you have access to exclusive content, resources,
            and features. Here&apos;s what&apos;s available:
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border p-4">
            <h5 className="font-medium mb-1">Exclusive Guides</h5>
            <p className="text-sm text-muted-foreground">
              In-depth tutorials and guides for members only.
            </p>
          </div>
          <div className="rounded-lg border p-4">
            <h5 className="font-medium mb-1">Member Resources</h5>
            <p className="text-sm text-muted-foreground">
              Download templates, tools, and resources.
            </p>
          </div>
          <div className="rounded-lg border p-4">
            <h5 className="font-medium mb-1">Community Access</h5>
            <p className="text-sm text-muted-foreground">
              Connect with other members in private channels.
            </p>
          </div>
          <div className="rounded-lg border p-4">
            <h5 className="font-medium mb-1">Priority Support</h5>
            <p className="text-sm text-muted-foreground">
              Get faster responses from our support team.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
