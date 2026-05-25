const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const reports = await prisma.report.findMany({ take: 1, orderBy: { updatedAt: 'desc' } });
  console.log(reports[0]?.content?.substring(0, 100));
}
main();
