// OSS: no verified upstream PRs are listed in the existing portfolio files.
export interface PR {
  title: string;
  repo: string;
  url: string;
  state: "merged" | "open";
  note: string;
}

export const prs: PR[] = [];

export const ossNote =
  "Public GitHub: github.com/ismail-hafiane. No upstream pull-request record is published in this portfolio yet.";
