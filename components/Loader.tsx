import { Mark } from "./Mark";

const Loader = () => (
  <div className='editor-loader' role='status'>
    <Mark />
    <p>Opening canvas…</p>
  </div>
);

export default Loader;
