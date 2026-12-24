import { publicSkillCatalog, skillCategories } from "@/lib/ai/skill-catalog";

export async function GET() {
  return Response.json(
    { skills: publicSkillCatalog, categories: skillCategories },
    { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" } }
  );
}
