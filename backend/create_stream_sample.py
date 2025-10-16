import pandas as pd
import os

# --- Configuration ---
# Path to the original, complete dataset
DATA_SOURCE_FILE = "C:\\Users\\plugn\\Downloads\\creditcard.csv" 
OUTPUT_FILE = os.path.join("data", "stream_sample.csv")
NUM_SAMPLES = 100 # How many transactions to include in the stream

def create_randomized_stream_sample():
    """
    Creates a randomized sample from the original dataset for streaming simulation.
    """
    print(f"Loading original dataset from: {DATA_SOURCE_FILE}")
    try:
        df = pd.read_csv(DATA_SOURCE_FILE)
    except FileNotFoundError:
        print(f"FATAL ERROR: '{DATA_SOURCE_FILE}' not found.")
        print("Please ensure the original creditcard.csv is in the specified path.")
        return

    # Take a random sample of rows from the entire dataset
    # Using a fixed random_state ensures the sample is the same every time you run it,
    # which can be good for consistent demos.
    stream_sample_df = df.sample(n=NUM_SAMPLES, random_state=42)
    
    # We don't need the 'Class' column for the streaming input,
    # as the model is predicting it.
    if 'Class' in stream_sample_df.columns:
        stream_sample_df = stream_sample_df.drop('Class', axis=1)

    # Save the sample to the output file
    stream_sample_df.to_csv(OUTPUT_FILE, index=False)
    
    print(f"\nSuccessfully created '{OUTPUT_FILE}' with {NUM_SAMPLES} random transactions for streaming.")


if __name__ == "__main__":
    create_randomized_stream_sample()