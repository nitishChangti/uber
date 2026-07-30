import axios from "axios";

class AuthService {
  baseUrl = import.meta.env.VITE_BASE_URL; // change this to your backend url

  async login(email, password) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/users/login`,
        {
          email,
          password,
        },
        {
          withCredentials: true,
        },
      );
      return response;
    } catch (error) {
      let err = error.response.data;
      console.log(err);
      return error;
    }
  }

  async register(username, email, password, phone) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/users/register`,
        {
          username,
          email,
          password,
          phone,
        },
        {
          withCredentials: true,
        },
      );
      return response;
    } catch (error) {
      console.error(error);
      let err = error.response.data;
      return err;
    }
  }

  async getCurrentUser() {
    try {
      const response = await axios.get(`${this.baseUrl}/users/getCurrentUser`, {
        withCredentials: true, // Ensure cookies are sent with the request
      });
      return response;
    } catch (error) {
      console.warn("Error fetching current user:", error);
      return error;
    }
  }

  async logOut() {
    try {
      const response = await axios.get(`${this.baseUrl}/users/logout`, {
        withCredentials: true,
      });
      return response;
    } catch (error) {
      let err = error.response.data;
      console.log(err);
      return err;
    }
  }

  async fetchLocationSuggestions(input) {
    try {
      const response = await axios.get(
        `${
          this.baseUrl
        }/maps/get-suggestions?input=${encodeURIComponent(input)}`,
        {
          withCredentials: true, // optional: include cookies if present
        },
      );
      return response;
    } catch (err) {
      console.log(err);
      return err;
    }
  }
}

const authService = new AuthService();

export { authService };
