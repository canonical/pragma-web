# select-chromatic

Lists the Storybook packages that a change affects, so `chromatic.yml` runs one Chromatic job per affected package.

## Inputs

| Input | Required | Meaning |
|---|---|---|
| `base` | yes | Commit the change is compared against: the pull request's base commit, or the commit before a push. |
| `head` | yes | Commit of the change. |

## Outputs

| Output | Meaning |
|---|---|
| `packages` | JSON array of `{ name, root, secret, externals }`, one entry per affected Storybook package; `[]` when none is affected. |

## What it does

A Storybook package is an Nx project tagged `chromatic` that declares `metadata.chromatic` in its Nx project configuration:

```json
{
  "tags": ["chromatic"],
  "metadata": {
    "chromatic": {
      "secret": "CHROMATIC_TOKEN_CANONICAL_REACT_DS_GLOBAL",
      "externals": ["configs/storybook/**", "packages/styles/**/!(*.test.*|*.stories.*|*.md|*.mdx)"]
    }
  }
}
```

`secret` is the name of the repository secret holding the package's Chromatic project token; the value stays a secret. `externals` are the paths whose change forces Chromatic to rebuild every story rather than only the changed ones.

`select.sh` asks Nx two questions and prints the answer in the log:

```sh
bunx nx show projects --affected --base=<base> --head=<head> --projects tag:chromatic --json
bunx nx show project <name> --json   # root and metadata.chromatic of each
```

A package is affected when one of its own files changes or one of the packages it depends on does, as Nx's project graph records it.

It fails, rather than return an empty selection, when no project is tagged `chromatic` (the project graph could not be read) or when a tagged project lacks `secret` or `externals`.

## What it never does

It changes no file, builds nothing and calls no remote service. Run it locally with `.github/actions/select-chromatic/select.sh <base> <head>`.

## Adding a Storybook

Add the tag and `metadata.chromatic` to the package's Nx project configuration, and the package's token as a repository secret under that name. No workflow changes.
