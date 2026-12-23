# Skills

A skill is a folder of written instructions, with optional starter files, that Claude Code loads when
a task matches its description. These four record how the explainer was made so the next one can be
made the same way. They are also readable as ordinary checklists.

| Skill | Use for | Starter files |
|---|---|---|
| [math-explainer](../.claude/skills/math-explainer/SKILL.md) | The whole pipeline; start here | none |
| [math-anatomy-figures](../.claude/skills/math-anatomy-figures/SKILL.md) | Isometric figures | none |
| [math-explainer-webapp](../.claude/skills/math-explainer-webapp/SKILL.md) | Page and widgets | page shell, template, build, plot kit, scaffold script, guidance digest |
| [math-explainer-video](../.claude/skills/math-explainer-video/SKILL.md) | The video | generator and composition skeletons |

All are under `.claude/skills/`.

## Outside tools they rely on

- The [anatomy](https://github.com/wheresryan22/anatomy) skill, installed separately.
- [HyperFrames](https://github.com/heygen-com/hyperframes).
- [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance). The webapp skill keeps a
  dated digest; fetch current guidance with `npx -y modern-web-guidance@latest search "<query>"`, then
  `retrieve "<id>"`.

## Contract

Each skill is `SKILL.md` with `name` and `description` in its front matter. The site build reads these
for the skill list, and a test checks that the count matches the folders.

## Verify

```sh
node scripts/build-site.mjs
node .claude/skills/math-explainer-webapp/scripts/new-explainer.mjs My-Concept "My concept"
```

The second creates a trial folder, which you can build with `node My-Concept/build.mjs` and then
delete. It refuses to write into a folder that is not empty.

## Known limits

- The scaffold creates no model and no video project; write those yourself.
- The skills were distilled from one explainer and may need changes for a concept that does not fit a
  two-axis example.
