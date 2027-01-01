export default function About() {
  return (
    <>
      <section className="card about">
        <h2>What is this project?</h2>
        <p>At CERN, scientists smash protons together to study what the universe is made of.
          Many particles created this way vanish almost instantly. Some break into two
          <b> muons</b>, which are like heavier cousins of the electron.</p>
        <p>By measuring the two muons, we can work out the mass of the particle they came from.
          Do this millions of times, and peaks appear on a graph. Each sharp peak is a known particle.</p>

        <h2>Why was it built?</h2>
        <p>One program working through millions of records takes time, and if it stops,
          work can be lost. This project splits the job into small pieces and shares them
          among several programs, called <b>workers</b>.</p>
        <p>It is like counting a huge pile of votes: each person counts one bundle,
          and the totals are added at the end.</p>

        <h2>What is it useful for?</h2>
        <p>It is a learning project, not a tool for new discoveries. It shows on a small scale
          an idea used to handle large amounts of data: split the work, run it in parallel
          and check that the answer is still right.</p>
      </section>

      <section className="card about">
        <h2>Build it yourself</h2>
        <ol>
          <li>Download the collision data from CERN Open Data (record 12341).</li>
          <li>Write a Python program that calculates the mass for each muon pair.</li>
          <li>Split the data into pieces and check the pieces add up to the same result.</li>
          <li>Use a Redis queue to hand the pieces to workers.</li>
          <li>Save each worker's result in a PostgreSQL database.</li>
          <li>Build an Express server to start runs and report progress.</li>
          <li>Build a React page to show the graph.</li>
        </ol>
        <a href="https://github.com/Rakshita006/dimuon-platform#readme">Commands and code on GitHub</a>
      </section>
    </>
  );
}