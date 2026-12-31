import { test } from 'node:test';
import assert from 'node:assert/strict';
import { render } from './sync.mjs';

function readme(skills) {
  return render({ profile: { fullName: 'Sample', bio: 'Developer' }, socialLinks: [], skills }).readme;
}

test('GitHub visibility is independent of portfolio visibility and supports older APIs', () => {
  const result = readme([
    { name: 'LegacySkill' },
    { name: 'BothSkill', showOnPortfolio: true, showOnGitHub: true },
    { name: 'GitOnlySkill', showOnPortfolio: false, showOnGitHub: true },
    { name: 'SiteOnlySkill', showOnPortfolio: true, showOnGitHub: false, categoryName: 'HiddenGroup' },
    { name: 'NeitherSkill', showOnPortfolio: false, showOnGitHub: false },
  ]);
  for (const name of ['LegacySkill', 'BothSkill', 'GitOnlySkill']) assert.ok(result.includes(name));
  assert.doesNotMatch(result, /SiteOnlySkill|NeitherSkill|HiddenGroup/);
});

test('hiding every skill removes the heading', () => {
  assert.doesNotMatch(readme([{ name: 'InvisibleSkill', showOnGitHub: false }]), /Tech Stack|InvisibleSkill/);
});
