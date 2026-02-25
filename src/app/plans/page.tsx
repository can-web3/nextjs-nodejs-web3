import { PlansList } from "@/components/plans";

export default function PlansPage() {
  return (
    <div className="container mx-auto py-8">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Choose Your Plan
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Select the subscription that works best for you
        </p>
      </div>

      <PlansList />
    </div>
  );
}
