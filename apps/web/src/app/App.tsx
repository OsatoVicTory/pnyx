import { BrowserRouter, Route, Routes } from "react-router-dom";

import { CreatePoll } from "../features/polls/CreatePoll";
import { PollDetail } from "../features/polls/PollDetail";
import { PollsPage } from "../features/polls/PollsPage";
import { ProposalDetail } from "../features/proposals/ProposalDetail";
import { ProposalsPage } from "../features/proposals/ProposalsPage";
import { ProposePage } from "../features/propose/ProposePage";
import { Layout } from "./Layout";
import { NotFound } from "./NotFound";

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<ProposalsPage />} />
          <Route path="proposals/:id" element={<ProposalDetail />} />
          <Route path="propose" element={<ProposePage />} />
          <Route path="polls" element={<PollsPage />} />
          <Route path="polls/new" element={<CreatePoll />} />
          <Route path="polls/:id" element={<PollDetail />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
