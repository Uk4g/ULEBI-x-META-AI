# Repository validation

Run the dependency-free repository checks from the repository root with Node.js
20 or newer:

```bash
node scripts/validate-repo.mjs
```

The script checks relative Markdown links in `README.md` and `docs/`, required
documentation (`README.md`, `docs/SELF-HOST.md`, `docs/SETUP-GUIDE.md`, and this
file), and `.env.example` files for non-placeholder secret values and
misspellings of the root `META_API_KEY` name. Use `--help` for command details.
