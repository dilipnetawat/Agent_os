# Agent Workforce & Intelligence Protocols

AgentOS coordinates six specialized autonomous agents:

```text
               +-------------------+
               |      Planner      |
               +---------+---------+
                         |
           +-------------+-------------+
           |                           |
           v                           v
+--------------------+       +--------------------+
|     Researcher     |       |     Developer      |
+----------+---------+       +---------+----------+
           |                           |
           v                           |
+--------------------+                 |
|      Analyst       |                 |
+----------+---------+                 |
           |                           |
           +-------------+-------------+
                         |
                         v
               +-------------------+
               |      Writer       |
               +---------+---------+
                         |
                         v
               +-------------------+
               |     Reviewer      | (Feedback loop up to 2 revisions)
               +-------------------+
```

## Agent Profiles

1. **Planner**:
   - Parses the user's objective into milestones and selects the smallest sufficient agent team.
   - Generates dependency graphs and constraints.
   - Detects missing prerequisite information.

2. **Researcher**:
   - Gathers evidence and ground-truth information via Gemini grounding and search APIs.
   - Maintains source provenance (title, URL, publication date, citation snippet).
   - Segregates verified facts from assumptions.

3. **Analyst**:
   - Evaluates findings, compares competitive entities, calculates market estimates, and categorizes risks.
   - Produces structured SWOT analysis and recommendation matrices.

4. **Developer / Architect**:
   - Designs technical architectures, data models, API schemas, and implementation roadmaps.
   - Strictly outputs validated designs; never executes arbitrary code directly.

5. **Writer**:
   - Synthesizes findings, analyses, and technical plans into cohesive, publication-ready deliverables.
   - Embeds citations and preserves verified source provenance.

6. **Reviewer**:
   - Validates the final deliverable against the original objective and factual evidence.
   - Issues targeted revision feedback (maximum 2 revision cycles).
   - Flags unsupported claims or unaddressed constraints.
